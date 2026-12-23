// Дороги с тропы в книгу.
import { type Note, notes } from '@tropa/content'
import type { Translator } from '@tropa/i18n'
import { go } from '../../nav/index.ts'
import type { CardAction } from './StepCard.tsx'

const openNote = (note: Note) =>
  go({ screen: 'book', place: { shelf: 'notes', at: String(notes.indexOf(note) + 1) } })
export const openPage = (page: string) => go({ screen: 'book', place: { shelf: 'manual', page } })
export const noteLinks = (list: Note[], { t }: Translator): CardAction[] =>
  list.map((note) => ({ label: t(note.title), run: () => openNote(note) }))
