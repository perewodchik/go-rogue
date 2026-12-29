// Протяжка за шапку, край окна или ручку шторки.
import type { PointerEvent } from 'react'

export interface Dragging {
  /** Сдвиг от места, где взяли. */
  onMove(dx: number, dy: number): void
  onEnd(dx: number, dy: number): void
  /** Протяжку прервала система: вернуть, как было. */
  onCancel(): void
}

/** begin зовём, когда взяли. Кнопки внутри нажимаются как обычно. */
export const dragged = (begin: () => Dragging) => (down: PointerEvent<HTMLElement>) => {
  if (down.button !== 0 || (down.target as Element).closest('button')) return
  const handle = down.currentTarget
  const { onMove, onEnd, onCancel } = begin()
  const shift = (event: globalThis.PointerEvent) =>
    [event.clientX - down.clientX, event.clientY - down.clientY] as const
  const move = (event: globalThis.PointerEvent) => onMove(...shift(event))
  const end = (event: globalThis.PointerEvent) => {
    stop()
    onEnd(...shift(event))
  }
  const cancel = () => {
    stop()
    onCancel()
  }
  const stop = () => {
    handle.removeEventListener('pointermove', move)
    handle.removeEventListener('pointerup', end)
    handle.removeEventListener('pointercancel', cancel)
  }
  handle.setPointerCapture(down.pointerId)
  handle.addEventListener('pointermove', move)
  handle.addEventListener('pointerup', end)
  handle.addEventListener('pointercancel', cancel)
}
