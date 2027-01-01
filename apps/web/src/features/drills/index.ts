import { lazy } from 'react'

export { DrillsScreen } from './DrillsScreen.tsx'
/** Черновик новой «Практики» для вкладки «Разработка». */
export const PracticeDraft = lazy(() => import('./draft/PracticeDraft.tsx'))
/** Стол под сборником: сам сборник рисует life. */
export const PracticeDesk = lazy(() => import('./draft/PracticeDesk.tsx'))
