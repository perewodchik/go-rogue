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

/** Открыли: клавиши слушает окно, даже если нажатая кнопка пропала. Закрыли: фокус там, где был. */
export function useOwnFocus() {
  const place = useRef<HTMLElement>(null)
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    const frame = place.current!
    const take = () => frame.focus({ preventScroll: true })
    const onClick = ({ detail, target }: MouseEvent) =>
      requestAnimationFrame(() => {
        // Вкладку выбрали мышью: стрелки должны листать ходы, а не соседние вкладки.
        const isChoice = detail > 0 && !!(target as Element).closest('[role="tab"], [role="radio"]')
        if (isChoice || document.activeElement === document.body) take()
      })
    take()
    frame.addEventListener('click', onClick)
    return () => {
      frame.removeEventListener('click', onClick)
      before?.focus({ preventScroll: true })
    }
  }, [])
  return place
}
