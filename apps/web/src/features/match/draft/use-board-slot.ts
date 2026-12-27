import { type RefObject, useLayoutEffect, useState } from 'react'

/** Доска выше своей ширины: снизу видна её толщина. */
const THICKNESS = 1.036

/**
 * Место под доску держит сетка, а рисует её сцена во весь экран. Меряем место и кладём туда
 * самую большую доску. Наложиться ничего не может: сетка уже отдала остальное другим.
 */
export function useBoardSlot(frame: RefObject<HTMLElement | null>): void {
  useLayoutEffect(() => {
    const root = frame.current!
    const { style } = root.closest<HTMLElement>('[data-stage]')!
    const measure = () => {
      const slot = root.querySelector('[data-slot]')!.getBoundingClientRect()
      const side = Math.floor(Math.min(slot.width, slot.height / THICKNESS))
      const height = Math.round(side * THICKNESS)
      const top = Math.round(slot.top + (slot.height - height) / 2)
      const left = Math.round(slot.left + (slot.width - side) / 2)
      style.setProperty('--board-inset', `${top}px auto auto ${left}px`)
      style.setProperty('--board-width', `${side}px`)
      style.setProperty('--board-height', `${height}px`)
    }
    // Место может сдвинуться и не изменившись в размере, поэтому следим и за соседями.
    const sizes = new ResizeObserver(measure)
    const watch = () => {
      sizes.disconnect()
      for (const part of [root, ...root.querySelectorAll('[data-slot], [data-part]')]) sizes.observe(part)
      measure()
    }
    const parts = new MutationObserver(watch)
    parts.observe(root, { childList: true, subtree: true })
    watch()
    return () => {
      sizes.disconnect()
      parts.disconnect()
    }
  }, [frame])
}

/** Что помещается в середине листа. */
export type Room = 'line' | 'some' | 'full'
const SOME = 112
const FULL = 236
export function useRoom(part: RefObject<HTMLElement | null>, isShown: boolean): Room {
  const [room, setRoom] = useState<Room>('line')
  useLayoutEffect(() => {
    if (!isShown) return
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
