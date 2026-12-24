// Одна из копий сервера. Перед каждым запросом догоняет общий журнал, после записи дописывает в него своё.
import { randomUUID } from 'node:crypto'
import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Company } from '../games/room.ts'
import type { Rooms } from '../games/rooms.ts'
import { openStore, type Store, STORE_FILE } from '../store/store.ts'
import { Gate } from './Gate.ts'
import type { Ledger } from './ledger.ts'

/** Как часто смотреть, не сходил ли соперник через другую копию. */
const LOOK_EVERY = 1000
/** Остальные считают, что здесь кто-то есть, 12 секунд. */
const REMIND_AFTER = 4000
const MAX_TRIES = 12

/** Копия отстала безнадёжно: её часть журнала уже убрали. Открывают новую. */
export class LostCopy extends Error {}

export interface CopyParts {
  ledger: Ledger
  folder: string
  /** Через сколько записей делать новый снимок. */
  snapshotEvery?: number
}

/** База этой копии: последний снимок и всё, что случилось после него. */
export async function openCopy(parts: CopyParts): Promise<Copy> {
  const { ledger, folder } = parts
  let snapshot = await ledger.snapshot()
  if (!snapshot) {
    const empty = openStore(join(folder, 'empty'))
    await ledger.keepSnapshot({ seq: 0, data: bytesOf(empty, folder) })
    empty.close()
    snapshot = (await ledger.snapshot())!
  }
  writeFileSync(join(folder, STORE_FILE), snapshot.data)
  const { changes } = await ledger.look(snapshot.seq, '', null)
  const seq = changes.at(-1)?.seq ?? snapshot.seq
  let version = 0
  const store = openStore(folder, (old) => {
    for (const { data } of changes) old.apply(data)
    version = versionOf(old)
  })
  const copy = new Copy(store, parts, seq)
  // Базу перевели на новую версию: старый снимок с новыми записями уже не сойдётся.
  if (versionOf(store) !== version) await copy.keepSnapshot()
  return copy
}

const versionOf = (store: Store) => store.one<{ user_version: number }>('PRAGMA user_version')!.user_version

function bytesOf(store: Store, folder: string): Uint8Array {
  const file = join(folder, `${randomUUID()}.db`)
  store.copyTo(file)
  const bytes = readFileSync(file)
  rmSync(file)
  return bytes
}

export class Copy {
  readonly store: Store
  readonly gate = new Gate()
  private readonly name = randomUUID()
  private readonly ledger: Ledger
  private readonly folder: string
  private readonly snapshotEvery: number
  private seq: number
  private rooms: Rooms | null = null
  private line: Promise<unknown> = Promise.resolve()
  private told = { company: '{}', at: 0 }

  constructor(store: Store, { ledger, folder, snapshotEvery = 200 }: CopyParts, seq: number) {
    this.store = store
    this.ledger = ledger
    this.folder = folder
    this.snapshotEvery = snapshotEvery
    this.seq = seq
  }

  /** Партии в памяти живут по тем же правилам: чужое доходит до зрителей, своё идёт через журнал. */
  attach(rooms: Rooms): void {
    this.rooms = rooms
    rooms.onTimer = (work) => void this.change(work).catch(console.error)
    const look = () => this.queue(() => this.catchUp()).catch(console.error)
    let isLooking = false
    setInterval(() => {
      const isWatched = Object.keys(rooms.near).length > 0 || this.told.company !== '{}'
      if (!isWatched || isLooking) return
      isLooking = true
      void look().finally(() => (isLooking = false))
    }, LOOK_EVERY).unref()
  }

  /**
   * Выполняет работу и сохраняет всё, что она изменила. Номер в журнале успел занять другой:
   * работа начинается заново на свежей базе. undo убирает следы неудачной попытки.
   */
  change(work: () => unknown, undo?: () => void): Promise<void> {
    return this.queue(async () => {
      for (let i = 0; i < MAX_TRIES; i++) {
        await this.catchUp()
        if (await this.attempt(work)) return
        undo?.()
      }
      throw new Error('Не удалось сохранить: журнал всё время занят')
    })
  }

  private async attempt(work: () => unknown): Promise<boolean> {
    const { store, gate } = this
    let isKept = false
    let isChanged = false
    gate.hold()
    store.beginUnit()
    try {
      await work()
      const data = store.unitChanges()
      isChanged = data.length > 0
      isKept = !isChanged || (await this.ledger.append({ seq: this.seq + 1, data }))
    } finally {
      store.endUnit(isKept)
      if (!isKept) {
        gate.drop()
        this.rooms?.refresh()
      }
    }
    if (!isKept) return false
    if (isChanged) this.seq++
    gate.release()
    if (isChanged && this.seq % this.snapshotEvery === 0) await this.keepSnapshot().catch(console.error)
    return true
  }

  async keepSnapshot(): Promise<void> {
    await this.ledger.keepSnapshot({ seq: this.seq, data: bytesOf(this.store, this.folder) })
  }

  private async catchUp(): Promise<void> {
    const { changes, others } = await this.ledger.look(this.seq, this.name, this.news())
    for (const { seq, data } of changes) {
      if (seq !== this.seq + 1) throw new LostCopy(`В журнале нет записи ${this.seq + 1}`)
      this.store.apply(data)
      this.seq = seq
    }
    if (changes.length) this.rooms?.refresh()
    this.rooms?.setFar(joinCompanies(others))
  }

  /** Кто смотрит партии здесь. null: остальные это уже знают. */
  private news(): string | null {
    const company = JSON.stringify(this.rooms?.near ?? {})
    const now = Date.now()
    const isOld = company !== '{}' && now - this.told.at > REMIND_AFTER
    if (company === this.told.company && !isOld) return null
    this.told = { company, at: now }
    return company
  }

  private queue<T>(work: () => Promise<T>): Promise<T> {
    const done = this.line.then(work)
    this.line = done.catch(() => {})
    return done
  }
}

function joinCompanies(others: string[]): Map<string, Company> {
  const all = new Map<string, Company>()
  for (const text of others)
    for (const [id, one] of Object.entries(JSON.parse(text) as Record<string, Company>)) {
      const before = all.get(id)
      all.set(id, {
        B: one.B || !!before?.B,
        W: one.W || !!before?.W,
        host: one.host || !!before?.host,
        watchers: [...(before?.watchers ?? []), ...one.watchers],
      })
    }
  return all
}
