import articles from './data/built/articles.json' with { type: 'json' }
import noteData from './data/built/notes.json' with { type: 'json' }
import pages from './data/built/page-index.json' with { type: 'json' }
import type { Manual, Note } from './book-types.ts'

export const notes = noteData as unknown as Note[]

/** Название и главная мысль каждой страницы учебника: они нужны тропе и навыкам раньше самого учебника. */
export const manualIndex: Record<string, { title: string; lead: string }> = pages

/** Главная страница учебника по уроку. Нет: про этот урок отдельной страницы не написано. */
export const articleOf = (lesson: string): string | undefined => (articles as Record<string, string>)[lesson]
/** Та же страница, но только у первого из её уроков: кружочек на тропе всегда ведёт к новому. */
export function newArticleOf(lesson: string): string | undefined {
  const page = articleOf(lesson)
  return Object.entries(articles).find(([, known]) => known === page)?.[0] === lesson ? page : undefined
}

let loaded: Promise<Manual> | undefined
/** Учебник загружается, когда его открыли. */
export function loadManual(): Promise<Manual> {
  loaded ??= import('./data/built/manual.json', { with: { type: 'json' } }).then(
    (file) => file.default as unknown as Manual,
  )
  loaded.catch(() => (loaded = undefined))
  return loaded
}
