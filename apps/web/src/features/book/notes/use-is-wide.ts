import { useSyncExternalStore } from 'react'

const narrow = matchMedia('(max-width: 900px)')
const subscribe = (changed: () => void) => {
  narrow.addEventListener('change', changed)
  return () => narrow.removeEventListener('change', changed)
}
/** Хватает ли места на разворот. */
export const useIsWide = (): boolean => useSyncExternalStore(subscribe, () => !narrow.matches)
