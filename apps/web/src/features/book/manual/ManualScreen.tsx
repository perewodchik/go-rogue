import { loadManual } from '@tropa/content'
import { use } from 'react'
import { Contents } from './Contents.tsx'
import { GlancePage } from './GlancePage.tsx'
import { LessonPage } from './LessonPage.tsx'

/** Страница по имени из адреса. c1, c2: оглавление части. Нет такой: оглавление там, где закладка. */
export function ManualScreen({ page: id }: { page: string | undefined }) {
  const manual = use(loadManual())
  const page = manual.pages.find((page) => page.id === id)
  if (!page) return <Contents manual={manual} at={id} />
  return page.part === 'glance' ? (
    <GlancePage manual={manual} page={page} />
  ) : (
    <LessonPage manual={manual} page={page} />
  )
}
