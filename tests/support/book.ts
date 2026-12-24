// Книга в разных состояниях: полка, записки, учебник. С них начинаются снимки и сценарии.
import { notes } from '../../packages/content/src/index.ts'
import { progressAt } from './states.ts'

const written = notes.filter((note) => note.parts)
const titles = (upTo: number) => written.filter(({ stage }) => stage <= upTo).map(({ title }) => title)
const base = { ...progressAt(24, 7), notes: [], read: {} }

export const EMPTY = { ...base, ...progressAt(3, 7), notes: [], read: {} }
/** Записки первой главы, одна прочитана, и закладка в учебнике. */
export const READER = {
  ...base,
  notes: titles(0),
  read: { [written[0]!.title]: 1, 'manual/link': 1, 'manual/ladder': 1 },
  book: { last: 'manual', note: written[1]!.title, page: 'ladder', num: true },
}
export const ALL_NOTES = {
  ...base,
  notes: titles(6),
  book: { last: 'notes', note: written[2]!.title, page: '', num: true },
}
export const numberOf = (title: string) => notes.findIndex((note) => note.title === title) + 1
/** Записка с рисунками. */
export const PICTURED = written.find((note) => note.parts!.some((part) => typeof part !== 'string'))!

const page = (name: string, hash: string, state: object, langs = ['ru'], press: RegExp[] = []) => ({
  name: `book-${name}`,
  hash,
  state,
  langs,
  real: true as const,
  press,
})
const ALL = ['ru', 'en', 'zh']
export const BOOK_PAGES = [
  page('shelf', 'book', READER, ALL),
  page('shelf-empty', 'book', EMPTY),
  page('shelf-notes', 'book', ALL_NOTES),
  page('notes', 'book/notes', READER, ALL),
  page('notes-empty', 'book/notes', EMPTY),
  page('notes-far', 'book/notes/c5', READER),
  page('notes-second', 'book/notes/c7', READER, ['ru', 'en']),
  page('notes-full', 'book/notes/c1', ALL_NOTES),
  page('note-pictures', `book/notes/${numberOf(PICTURED.title)}`, ALL_NOTES, ALL),
  page('note-missing', `book/notes/${numberOf(PICTURED.title)}`, EMPTY),
  page('contents', 'book/manual', READER, ALL),
  page('contents-new', 'book/manual', EMPTY),
  ...['breath', 'ladder', 'words', 'head', 'price'].map((id) => page(id, `book/manual/${id}`, READER)),
  page('link-try', 'book/manual/link', READER, ['ru'], [/Попробовать/]),
  page('ladder-try', 'book/manual/ladder', EMPTY, ['ru'], [/Попробовать/]),
  page('head-mistake', 'book/manual/head', READER, ['ru'], [/Частая ошибка/, /В конец/]),
  page('ladder-moves', 'book/manual/ladder', READER, ['ru'], [/^Дальше/, /В конец/]),
  page('link', 'book/manual/link', READER, ALL),
  ...['r-before', 'r-capture', 'r-groups', 'r-pass'].map((id) => page(id, `book/manual/${id}`, READER)),
]
