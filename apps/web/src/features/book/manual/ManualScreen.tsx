import { loadManual } from '@tropa/content'
import { use } from 'react'
import { Contents } from './Contents.tsx'
import { GlancePage } from './GlancePage.tsx'
import { LessonPage } from './LessonPage.tsx'

/** Страница по имени из адреса. Нет такой: оглавление. */
export function ManualScreen({ page: id }: { page: string | undefined }) {
  const manual = use(loadManual())
  const page = manual.pages.find((page) => page.id === id)
  if (!page) return <Contents manual={manual} />
  return page.part === 'glance' ? (
    <GlancePage manual={manual} page={page} />
  ) : (
    <LessonPage manual={manual} page={page} />
  )
}
