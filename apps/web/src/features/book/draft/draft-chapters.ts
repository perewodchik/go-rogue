import type { Note } from '@tropa/content'
import type { Saved } from '../../../model/index.ts'
import { type Route, turnTo } from '../../../nav/index.ts'
import { chapters, openNotes } from '../notes/chapters.ts'
import { numberOf } from '../notes/collected.ts'

export type DraftChapter = (typeof chapters)[number] & {
  /** Номер главы, с единицы. */
  no: number
  /** Все записки главы и те, что висят на верёвке. */
  all: Note[]
  have: Note[]
  /** Человек дошёл до этого района. */
  isReached: boolean
}

/** everything: показать все готовые записки, даже если их ещё не отдали. Так видно полную верёвку. */
export const chaptersOf = (state: Saved, everything: boolean): DraftChapter[] =>
  chapters.map((chapter, i) => {
    const { all, have, reached } = openNotes(state, `c${i + 1}`)
    const written = all.filter((note) => note.parts)
    return {
      ...chapter,
      no: i + 1,
      all,
      have: everything ? written : have,
      isReached: i <= reached || (everything && written.length > 0),
    }
  })

export interface DraftPlace {
  chapter: DraftChapter
  note: Note
}
export function chapterAt(chapters: DraftChapter[], page: string | undefined): DraftPlace | null {
  for (const chapter of chapters)
    for (const note of chapter.have) if (String(numberOf(note)) === page) return { chapter, note }
  return null
}

const draftRoute = (note?: Note): Route => ({
  screen: 'dev',
  tool: 'notes',
  ...(note && { page: String(numberOf(note)) }),
})

const bookRoute = (note?: Note): Route => ({
  screen: 'book',
  place: { shelf: 'notes', ...(note && { at: String(numberOf(note)) }) },
})

/** Открывает записку или всю стену в «Знаниях». */
export const openBookNote = (note?: Note) => turnTo(bookRoute(note))

/** Открывает записку или всю стену в черновике. Адрес новый, а вкладка не открывается заново. */
export const openDraft = (note?: Note) => turnTo(draftRoute(note))
