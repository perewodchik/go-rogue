// Замечания: по файлу на каждое, рядом снимок и общий список. Файлы, а не база: их читают люди и помощник.
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { extname, join } from 'node:path'
import type { FeedbackItem, NewFeedback, Remark, RemarkMore } from '@tropa/protocol'
import type { PlayerKey } from '../accounts/player.ts'
import { cleanText } from '../clean.ts'
import { need } from '../fault.ts'
import type { Untrusted } from '../http/messages.ts'
import { dayOf, indexPage, type NoteFile } from './index-page.ts'
import type { Author, FeedbackNote } from './note.ts'
import type { Picture } from './picture.ts'
import { nameOf, readRemark, type Remarks } from './remarks.ts'

const MAX_FILES = 5000
const FILE = /^\d+-\d{4}-\d\d-\d\d\.json$/

const itemOf = ({ no, text, at, page, done, shot }: FeedbackNote): FeedbackItem => ({
  no,
  text,
  at,
  page,
  done: !!done,
  reply: done?.reply ?? '',
  shot: !!shot,
})

export class Feedback implements Remarks {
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
  add(remark: Untrusted<NewFeedback>, by: Author): number {
    const { picture, ...words } = readRemark(remark)
    const names = this.names()
    need(names.length < MAX_FILES, 'full', 507)
    const note = { ...words, by, done: null }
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
      .map(itemOf)
  }

  list(): Remark[] {
    return this.all()
      .reverse()
      .map((note) => ({ ...itemOf(note), by: nameOf(note.by) }))
  }
  more(no: number): RemarkMore | null {
    const note = this.all().find((note) => note.no === no)
    if (!note) return null
    const path = note.shot && join(this.folder, note.shot)
    const type = note.shot?.endsWith('.jpg') ? 'jpeg' : extname(note.shot ?? '').slice(1)
    const shot = path && existsSync(path) ? readFileSync(path).toString('base64') : null
    return { shot: shot && `data:image/${type};base64,${shot}`, ctx: note.ctx }
  }

  /** reply: что ответить автору. null возвращает замечание в открытые. */
  mark(no: number, reply: string | null): FeedbackNote | null {
    return this.change(no, {
      done: reply === null ? null : { at: Date.now(), reply: cleanText(reply, 2000) },
    })
  }
  edit(no: number, text: string): FeedbackNote | null {
    return this.change(no, { text })
  }
  private change(no: number, news: Partial<FeedbackNote>): FeedbackNote | null {
    const file = this.names().find((name) => parseInt(name) === no)
    const old = file ? this.read(file) : null
    if (!file || !old) return null
    const note = { ...old, ...news }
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
