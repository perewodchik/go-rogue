import { lazy } from 'react'

export { CourseShelf } from './CourseShelf.tsx'
export { CourseScreen } from './CourseScreen.tsx'
/** Черновик занятия нового курса. Виден только в «Разработке». */
export const CornersDraft = lazy(() => import('./draft/CornersDraft.tsx'))
