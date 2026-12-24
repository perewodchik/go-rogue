import { type District, districts, type Note, notes, route } from '@tropa/content'
import { isDone, type Saved } from '../../../model/index.ts'
import { collected } from './collected.ts'

/** Семь глав: район на главу, а салон занимает два тома. still: что лежит под списком. */
const STILLS = ['p-stack', 'p-spools', 'p-bowl', 'p-crate', 'p-lamp', 'p-lantern', 'p-lantern']
export const chapters: { district: District; name: string; still: string }[] = [
  ...districts.map((district) => ({ district, name: district.name })),
  { district: districts.at(-1)!, name: 'Салон, второй том' },
].map((chapter, i) => ({ ...chapter, still: STILLS[i]! }))

export interface OpenNotes {
  chapter: number
  /** До какой главы человек дошёл. */
  reached: number
  /** Все записки главы и те, что уже есть. */
  all: Note[]
  have: Note[]
  /** Записка из адреса, даже если её ещё нет. */
  asked: Note | null
  shown: Note | null
}

/** Что открыть по адресу. На узком экране список и записка на разных страницах. */
export function openNotes(state: Saved, at: string | undefined, isWide: boolean): OpenNotes {
  const mine = collected(state)
  const passed = route.filter((step) => isDone(state, step.id)).map((step) => step.district.chapter)
  const reached = Math.max(0, ...passed, ...mine.map((note) => note.stage))
  const asked = /^\d+$/.test(at ?? '') ? (notes[Number(at) - 1] ?? null) : null
  const last = mine.find((note) => note.title === state.book?.note)
  const fromAddress = /^c\d$/.test(at ?? '') && chapters[Number(at![1]) - 1] ? Number(at![1]) - 1 : null
  const chapter = fromAddress ?? asked?.stage ?? last?.stage ?? reached
  const all = notes.filter((note) => note.stage === chapter)
  const have = all.filter((note) => mine.includes(note))
  const first = isWide ? (have.find((note) => note === last) ?? have[0] ?? null) : null
  const shown = asked ? (mine.includes(asked) ? asked : null) : first
  return { chapter, reached, all, have, asked, shown }
}
