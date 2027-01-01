import { lazy } from 'react'

export { DrillsScreen } from './DrillsScreen.tsx'
/** Черновик новой «Практики» для вкладки «Разработка». */
export const PracticeDraft = lazy(() => import('./draft/PracticeDraft.tsx'))
