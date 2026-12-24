import { useMedia } from '../../../platform/index.ts'

/** Хватает ли места на разворот. */
export const useIsWide = (): boolean => useMedia('(min-width: 981px)')
