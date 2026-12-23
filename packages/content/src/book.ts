import noteData from './data/built/notes.json' with { type: 'json' }
import titles from './data/built/page-titles.json' with { type: 'json' }
import type { Manual, Note } from './book-types.ts'

export const notes = noteData as unknown as Note[]

/** Названия страниц учебника: они нужны тропе и навыкам раньше самого учебника. */
export const pageTitles: Record<string, string> = titles

let loaded: Promise<Manual> | undefined
/** Учебник загружается, когда его открыли. */
export function loadManual(): Promise<Manual> {
  loaded ??= import('./data/built/manual.json', { with: { type: 'json' } }).then(
    (file) => file.default as unknown as Manual,
  )
  loaded.catch(() => (loaded = undefined))
  return loaded
}
