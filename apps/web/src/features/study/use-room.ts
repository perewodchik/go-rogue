import { useEffect, useRef, useState } from 'react'
import type { Room } from './place.ts'

const now = (): Room => ({ width: innerWidth, height: innerHeight })

/** Размер окна браузера. */
export function useRoom(): Room {
  const [room, setRoom] = useState(now)
  useEffect(() => {
    const update = () => setRoom(now())
    addEventListener('resize', update)
    return () => removeEventListener('resize', update)
  }, [])
  return room
}

/** Открыли: клавиши слушает окно. Закрыли: фокус там, где был. */
export function useOwnFocus() {
  const place = useRef<HTMLElement>(null)
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    place.current!.focus({ preventScroll: true })
    return () => before?.focus({ preventScroll: true })
  }, [])
  return place
}
