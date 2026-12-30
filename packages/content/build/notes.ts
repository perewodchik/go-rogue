import type { Note } from '../src/book-types.ts'
import type { Numbers } from './numbers.ts'
import { readSenseis, type SenseisDiagram, toDiagram } from './sources.ts'

interface SenseisPage {
  title: string
  about: string
  step: string
  where: string
  note: string | null
  stage: number
  page: string
  parts?: (string | { text: string; sgf?: SenseisDiagram })[]
}

export const buildNotes = ({ notes }: Numbers): Note[] =>
  readSenseis<SenseisPage[]>('book').map(({ title, about, step, where, note, stage, page, parts }) => ({
    id: (notes[page] ??= title),
    title,
    about,
    giver: where,
    step,
    words: note,
    stage,
    page,
    ...(parts && {
      parts: parts.map((part) => {
        if (typeof part === 'string') return part
        return part.sgf ? toDiagram(part.text, part.sgf) : part.text
      }),
    }),
  }))
