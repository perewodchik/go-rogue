import { useSyncExternalStore } from 'react'

const useMedia = (query: MediaQueryList): boolean =>
  useSyncExternalStore(
    (changed) => {
      query.addEventListener('change', changed)
      return () => query.removeEventListener('change', changed)
    },
    () => query.matches,
  )
const wide = matchMedia('(min-width: 981px)')
const roomy = matchMedia('(min-width: 1240px)')

/** Хватает ли места на разворот. */
export const useIsWide = (): boolean => useMedia(wide)
/** Хватает ли места на оглавление рядом со страницей учебника. */
export const useIsRoomy = (): boolean => useMedia(roomy)
