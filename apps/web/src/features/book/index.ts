import { lazy } from 'react'

export { BookScreen } from './BookScreen.tsx'
/** Черновик записок для вкладки «Разработка»: игроку его код не загружается. */
export const NotesDraft = lazy(() => import('./draft/NotesDraft.tsx'))
/** Черновик раздела «Знания», который заменит «Книгу». */
export const KnowledgeDraft = lazy(() => import('./draft/KnowledgeDraft.tsx'))
