import { type RefObject, useLayoutEffect, useState, useSyncExternalStore } from 'react'

const WIDE = '(min-aspect-ratio: 23/20)'
/** Сколько высоты остаётся без доски: со строками под игроками и со строками попросторнее. */
const LINES = 330
const AIRY = 400
const LOW = 560
const PHONE = 760

export type Space = 'tight' | 'lines' | 'airy'
export interface Layout {
  isWide: boolean
  /** tight: под именами игроков строк нет, важное пишем вместо имени. */
  space: Space
}
const readSpace = (isWide: boolean): Space => {
  if (isWide) return innerHeight > LOW ? 'airy' : 'tight'
  const isPhone = innerWidth <= PHONE
  const spare = innerHeight - (isPhone ? innerWidth * 1.067 : innerWidth - 32)
  return spare >= AIRY && isPhone ? 'airy' : spare >= LINES ? 'lines' : 'tight'
}
const readKey = (): `${boolean} ${Space}` => {
  const isWide = matchMedia(WIDE).matches
  return `${isWide} ${readSpace(isWide)}`
}
const follow = (listen: () => void) => {
  addEventListener('resize', listen)
  return () => removeEventListener('resize', listen)
}
/** Как лежит окно и сколько в нём места. Порог ширины тот же, что в SimStage.module.css. */
export function useLayout(): Layout {
  const [wide, space] = useSyncExternalStore(follow, readKey).split(' ') as [string, Space]
  return { isWide: wide === 'true', space }
}

/** Что помещается в середине листа на широком окне. */
export type Room = 'line' | 'some' | 'full'
const SOME = 84
const FULL = 200
export function useRoom(part: RefObject<HTMLElement | null>, isShown: boolean): Room {
  const [room, setRoom] = useState<Room>('line')
  useLayoutEffect(() => {
    if (!isShown) return setRoom('line')
    const measure = () => {
      const { clientHeight } = part.current!
      setRoom(clientHeight >= FULL ? 'full' : clientHeight >= SOME ? 'some' : 'line')
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(part.current!)
    return () => observer.disconnect()
  }, [part, isShown])
  return room
}
