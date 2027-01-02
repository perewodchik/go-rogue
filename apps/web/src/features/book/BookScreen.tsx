// Раздел «Знания»: полка с книгами и курсы, а дальше сами книги, записки и справочник.
import { Page } from '@tropa/ui'
import { Suspense } from 'react'
import type { Saved } from '../../model/index.ts'
import type { BookPlace } from '../../nav/index.ts'
import { ManualScreen } from './manual/ManualScreen.tsx'
import { NotesPage } from './notes/NotesPage.tsx'
import { type CourseInfo, Knowledge } from './shelf/Knowledge.tsx'

interface BookProps {
  place: BookPlace
  /** Карточки курсов. Их собирает app. */
  courses(state: Saved): CourseInfo[]
}
export function BookScreen({ place, courses }: BookProps) {
  if (place.shelf === 'notes') return <NotesPage at={place.at} />
  if (place.shelf === 'all')
    return (
      <Page>
        <Knowledge courses={courses} />
      </Page>
    )
  return (
    <Suspense>
      <ManualScreen page={place.page} />
    </Suspense>
  )
}
