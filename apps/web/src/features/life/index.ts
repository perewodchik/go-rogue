import { lazy } from 'react'

export { LifePage } from './LifePage.tsx'
export { LifeScreen } from './LifeScreen.tsx'
export { PracticeScreen } from './PracticeScreen.tsx'
export { LifeShelf } from './LifeShelf.tsx'
export { lifeDecks } from './decks.ts'
/** Черновик страницы сборника. Открывается на примерке «Практики». */
export const LifeCardsDraft = lazy(() => import('./draft/LifeCardsDraft.tsx'))
