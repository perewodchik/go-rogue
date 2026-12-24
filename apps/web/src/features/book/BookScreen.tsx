// Книга: полка, а на ней две книги. Записки отдают соперники, учебник открыт сразу весь.
import { Suspense } from 'react'
import type { BookPlace } from '../../nav/index.ts'
import { ManualScreen } from './manual/ManualScreen.tsx'
import { NotesPage } from './notes/NotesPage.tsx'
import { Shelf } from './shelf/Shelf.tsx'

export function BookScreen({ place }: { place: BookPlace }) {
  if (place.shelf === 'notes') return <NotesPage at={place.at} />
  if (place.shelf === 'all') return <Shelf />
  return (
    <Suspense>
      <ManualScreen page={place.page} />
    </Suspense>
  )
}
