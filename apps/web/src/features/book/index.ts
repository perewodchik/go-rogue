import { lazy } from 'react'

export { BookScreen } from './BookScreen.tsx'
/** Черновик записок для вкладки «Разработка»: игроку его код не загружается. */
/** Черновик оглавления, там же. */
export const ContentsDraft = lazy(() => import('./draft/ContentsDraft.tsx'))
export const NotesDraft = lazy(() => import('./draft/NotesDraft.tsx'))
