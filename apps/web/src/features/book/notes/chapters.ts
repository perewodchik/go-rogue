import { type District, districts, type Note, notes, route } from '@tropa/content'
import { isDone, type Saved } from '../../../model/index.ts'
import { collected } from './collected.ts'

/** Семь глав: район на главу, а салон занимает два тома. still: что лежит под списком. */
const STILLS = ['p-stack', 'p-spools', 'p-bowl', 'p-crate', 'p-lamp', 'p-lantern', 'p-lantern']
export const chapters: { district: District; name: string; still: string }[] = [
  ...districts.map((district) => ({ district, name: district.name })),
  { district: districts.at(-1)!, name: 'Салон, второй том' },
].map((chapter, i) => ({ ...chapter, still: STILLS[i]! }))

const notesOf = (chapter: number): Note[] => notes.filter(({ stage }) => stage === chapter)
/** Который разворот книги занимает глава: у неё самой один и по одному у каждой записки. */
const startOf = (chapter: number): number =>
  chapters.slice(0, chapter).reduce((sum, _, i) => sum + 1 + notesOf(i).length, 0)

export interface OpenNotes {
  chapter: number
  /** До какой главы человек дошёл. */
  reached: number
  /** Все записки главы и те, что уже есть. */
  all: Note[]
  have: Note[]
  /** Записка из адреса, даже если её ещё нет. */
  asked: Note | null
  /** Записка из адреса, если она есть. */
  shown: Note | null
  /** Который это разворот книги. */
  at: number
}

/** Что открыть по адресу: записку или начало главы. Без адреса открываем главу, до которой дошли. */
export function openNotes(state: Saved, at: string | undefined): OpenNotes {
  const mine = collected(state)
  const passed = route.filter((step) => isDone(state, step.id)).map((step) => step.district.chapter)
  const reached = Math.max(0, ...passed, ...mine.map((note) => note.stage))
  const asked = /^\d+$/.test(at ?? '') ? (notes[Number(at) - 1] ?? null) : null
  const last = mine.find((note) => note.id === state.book?.note)
  const fromAddress = /^c\d$/.test(at ?? '') && chapters[Number(at![1]) - 1] ? Number(at![1]) - 1 : null
  const chapter = fromAddress ?? asked?.stage ?? last?.stage ?? reached
  const all = notesOf(chapter)
  return {
    chapter,
    reached,
    all,
    have: all.filter((note) => mine.includes(note)),
    asked,
    shown: asked && mine.includes(asked) ? asked : null,
    at: startOf(chapter) + (asked ? all.indexOf(asked) + 1 : 0),
  }
}
