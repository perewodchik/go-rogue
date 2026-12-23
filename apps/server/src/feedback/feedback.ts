// Замечания: по файлу на каждое, рядом снимок и общий список. Файлы, а не база: их читают люди и помощник.
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { FeedbackItem, NewFeedback } from '@tropa/protocol'
import type { PlayerKey } from '../accounts/player.ts'
import { cleanLine, cleanText } from '../clean.ts'
import { need } from '../fault.ts'
import type { Untrusted } from '../http/messages.ts'
import { dayOf, indexPage, type NoteFile } from './index-page.ts'
import type { Author, FeedbackNote } from './note.ts'
import { type Picture, readPicture } from './picture.ts'

const MAX_FILES = 5000
const MAX_CONTEXT = 100e3
const FILE = /^\d+-\d{4}-\d\d-\d\d\.json$/

export class Feedback {
  readonly folder: string
  /** Чьё замечание: чтобы не перечитывать все файлы. */
  private owners: Map<string, PlayerKey | undefined> | null = null

  constructor(data: string) {
    this.folder = join(data, 'feedback')
    mkdirSync(this.folder, { recursive: true })
    if (!existsSync(join(this.folder, 'INDEX.md'))) this.writeIndex()
  }

  all(): FeedbackNote[] {
    return this.files().map(({ note }) => note)
  }

  /** Возвращает номер замечания. */
  add({ text, shot, page, ctx }: Untrusted<NewFeedback>, by: Author): number {
    const words = cleanText(text, 4000)
    need(words.length >= 2, 'empty')
    const picture = shot ? readPicture(typeof shot === 'string' ? shot : '') : null
    const names = this.names()
    need(names.length < MAX_FILES, 'full', 507)
    const note = { page: cleanLine(page, 200), text: words, by, ctx: readContext(ctx), done: null }
    // Номер мог занять соседний запрос, тогда берём следующий.
    let no = names.length ? parseInt(names.at(-1)!) + 1 : 1
    while (!this.create({ ...note, no, at: Date.now(), shot: null }, picture)) no++
    this.writeIndex()
    return no
  }

  /** Свои замечания, новые сверху. */
  mine(keys: PlayerKey[]): FeedbackItem[] {
    return [...this.ownerIndex()]
      .filter(([, key]) => key && keys.includes(key))
      .flatMap(([file]) => this.read(file) ?? [])
      .reverse()
      .slice(0, 100)
      .map(({ no, text, at, page, done, shot }) => {
        return { no, text, at, page, done: !!done, reply: done?.reply ?? '', shot: !!shot }
      })
  }

  /** reply: что ответить автору. null возвращает замечание в открытые. */
  mark(no: number, reply: string | null): FeedbackNote | null {
    const file = this.names().find((name) => parseInt(name) === no)
    const note = file ? this.read(file) : null
    if (!file || !note) return null
    note.done = reply === null ? null : { at: Date.now(), reply: cleanText(reply, 2000) }
    this.write(file, note)
    this.writeIndex()
    return note
  }

  /** Замечания переходят к другому автору: гость завёл аккаунт или аккаунт удалили. */
  reassign(from: PlayerKey, by: Author): void {
    const owners = this.ownerIndex()
    for (const [file, key] of owners) {
      const note = key === from ? this.read(file) : null
      if (!note) continue
      this.write(file, { ...note, by })
      owners.set(file, by.key)
    }
  }

  private create(note: FeedbackNote, picture: Picture | null): boolean {
    const base = `${note.no}-${dayOf(note.at)}`
    if (picture) note.shot = `${base}.${picture.ext}`
    try {
      writeFileSync(join(this.folder, `${base}.json`), JSON.stringify(note, null, 2), { flag: 'wx' })
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'EEXIST') return false
      throw error
    }
    if (picture && note.shot) writeFileSync(join(this.folder, note.shot), picture.bytes)
    this.ownerIndex().set(`${base}.json`, note.by.key)
    return true
  }

  private names(): string[] {
    return readdirSync(this.folder)
      .filter((name) => FILE.test(name))
      .sort((a, b) => parseInt(a) - parseInt(b))
  }
  private files(): NoteFile[] {
    return this.names().flatMap((file) => {
      const note = this.read(file)
      return note ? [{ file, note }] : []
    })
  }
  private read(file: string): FeedbackNote | null {
    try {
      return JSON.parse(readFileSync(join(this.folder, file), 'utf8')) as FeedbackNote
    } catch {
      return null
    }
  }
  /** Сначала рядом, потом на место: оборванная запись не испортит замечание. */
  private write(file: string, note: FeedbackNote): void {
    const path = join(this.folder, file)
    writeFileSync(`${path}.tmp`, JSON.stringify(note, null, 2))
    renameSync(`${path}.tmp`, path)
  }
  private writeIndex(): void {
    writeFileSync(join(this.folder, 'INDEX.md'), indexPage(this.files()))
  }
  private ownerIndex(): Map<string, PlayerKey | undefined> {
    this.owners ??= new Map(this.names().map((file) => [file, this.read(file)?.by?.key]))
    return this.owners
  }
}

/** Что было на экране. Слишком длинное обрезаем, но не теряем. */
function readContext(context: unknown): unknown {
  if (!context || typeof context !== 'object') return null
  const text = JSON.stringify(context)
  return text.length < MAX_CONTEXT ? context : { cut: text.slice(0, MAX_CONTEXT) }
}
