import { loadManual } from '@tropa/content'
import { use } from 'react'
import { ArticlePage } from './ArticlePage.tsx'
import { ComparePage } from './ComparePage.tsx'
import { Contents } from './Contents.tsx'
import { GlancePage } from './GlancePage.tsx'
import { LessonPage } from './LessonPage.tsx'

const VIEWS = { steps: LessonPage, article: ArticlePage, compare: ComparePage }

/** Страница по имени из адреса. c1, c2: оглавление части. Нет такой: оглавление там, где закладка. */
export function ManualScreen({ page: id }: { page: string | undefined }) {
  const manual = use(loadManual())
  const page = manual.pages.find((page) => page.id === id)
  if (!page) return <Contents manual={manual} at={id} />
  const View = page.part === 'glance' ? GlancePage : VIEWS[page.view ?? 'steps']
  return <View manual={manual} page={page} />
}
