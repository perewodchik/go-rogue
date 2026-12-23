import noteData from './data/built/notes.json' with { type: 'json' }
import pages from './data/built/page-index.json' with { type: 'json' }
import type { Manual, Note } from './book-types.ts'

export const notes = noteData as unknown as Note[]

/** Название и главная мысль каждой страницы учебника: они нужны тропе и навыкам раньше самого учебника. */
export const manualIndex: Record<string, { title: string; lead: string }> = pages

let loaded: Promise<Manual> | undefined
/** Учебник загружается, когда его открыли. */
export function loadManual(): Promise<Manual> {
  loaded ??= import('./data/built/manual.json', { with: { type: 'json' } }).then(
    (file) => file.default as unknown as Manual,
  )
  loaded.catch(() => (loaded = undefined))
  return loaded
}
