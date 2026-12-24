import { useMedia } from '../platform/index.ts'

/** Узкий телефон: доска во всю ширину, рядом с ней ничего не встанет. */
export const useIsPhone = (): boolean => useMedia('(max-width: 760px)')
