import { lazy } from 'react'

export { BookScreen } from './BookScreen.tsx'
/** Все готовые записки разом для вкладки «Разработка»: игроку его код не загружается. */
export const NotesDraft = lazy(() => import('./draft/NotesDraft.tsx'))
