// Панель берут за шапку и тащат куда угодно. Шапка всегда остаётся под рукой.
import type { CSSProperties, PointerEvent } from 'react'

export interface Spot {
  x: number
  y: number
}

/** Сколько панели обязано остаться в окне: если окно стало меньше, она сама подвинется. */
const GRIP = 80
const HEAD = 48

export const placeAt = ({ x, y }: Spot): CSSProperties => ({
  left: `clamp(${GRIP}px - var(--width), ${x}px, 100vw - ${GRIP}px)`,
  top: `clamp(0px, ${y}px, 100vh - ${HEAD}px)`,
})

/** Обработчик для шапки. Кнопки в ней нажимаются как обычно. */
export const dragging = (onMove: (spot: Spot) => void) => (down: PointerEvent<HTMLElement>) => {
  const head = down.currentTarget
  if (down.button !== 0 || (down.target as Element).closest('button')) return
  const box = head.getBoundingClientRect()
  const move = (event: globalThis.PointerEvent) =>
    onMove({
      x: Math.round(box.left + event.clientX - down.clientX),
      y: Math.round(box.top + event.clientY - down.clientY),
    })
  const stop = () => {
    head.removeEventListener('pointermove', move)
    head.removeEventListener('lostpointercapture', stop)
  }
  head.setPointerCapture(down.pointerId)
  head.addEventListener('pointermove', move)
  head.addEventListener('lostpointercapture', stop)
}
