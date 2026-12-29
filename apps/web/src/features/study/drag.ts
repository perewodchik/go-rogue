// Протяжка за шапку, край окна или ручку шторки.
import type { PointerEvent } from 'react'

export interface Dragging {
  /** Сдвиг от места, где взяли. */
  onMove(dx: number, dy: number): void
  /** speed: как быстро вели вниз в конце, пикселей в миллисекунду. */
  onEnd(dx: number, dy: number, speed: number): void
  /** Протяжку прервала система или Escape: вернуть, как было. */
  onCancel(): void
  /** Нажали и отпустили на месте. */
  onTap?(): void
}
/** Рука дрогнула при нажатии: это ещё не протяжка. */
const SLACK = 4
/** По стольким миллисекундам в конце считаем скорость. */
const LATELY = 80

/** begin зовём, когда взяли. Кнопки внутри нажимаются как обычно. */
export const dragged =
  (begin: (down: PointerEvent<HTMLElement>) => Dragging) => (down: PointerEvent<HTMLElement>) => {
    if (down.button !== 0 || (down.target as Element).closest('button')) return
    const handle: HTMLElement = down.currentTarget
    const { onMove, onEnd, onCancel, onTap } = begin(down)
    let isMoving = false
    let trace = [{ at: down.timeStamp, y: down.clientY }]
    const shift = (event: globalThis.PointerEvent) =>
      [event.clientX - down.clientX, event.clientY - down.clientY] as const
    const listening = new AbortController()
    const { signal } = listening
    const cancel = () => {
      listening.abort()
      if (isMoving) onCancel()
    }
    handle.setPointerCapture(down.pointerId)
    handle.addEventListener(
      'pointermove',
      (event) => {
        const [dx, dy] = shift(event)
        isMoving ||= Math.hypot(dx, dy) > SLACK
        if (!isMoving) return
        trace = [
          ...trace.filter(({ at }) => event.timeStamp - at < LATELY),
          { at: event.timeStamp, y: event.clientY },
        ]
        onMove(dx, dy)
      },
      { signal },
    )
    handle.addEventListener(
      'pointerup',
      (event) => {
        listening.abort()
        if (!isMoving) return onTap?.()
        const first = trace.find(({ at }) => event.timeStamp - at < LATELY)
        const speed = first ? (event.clientY - first.y) / Math.max(1, event.timeStamp - first.at) : 0
        onEnd(...shift(event), speed)
      },
      { signal },
    )
    handle.addEventListener('pointercancel', cancel, { signal })
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || !isMoving) return
      // Окно тем же нажатием не закрываем.
      event.stopImmediatePropagation()
      event.preventDefault()
      cancel()
    }
    addEventListener('keydown', onKey, { signal, capture: true })
  }
