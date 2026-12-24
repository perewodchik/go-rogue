import { useI18n } from '@tropa/i18n'
import { type PointerEvent, useRef, useState } from 'react'
import { useDraft } from '../core/draft.ts'
import { drawMarks, frameOf, type Mark, type Spot } from '../core/marks.ts'
import type { DraftShot } from '../core/types.ts'
import { addMark } from '../core/window.ts'
import styles from './Feedback.module.css'

export interface PadSize {
  width: number
  height: number
  /** Сколько точек страницы в одной точке картинки. */
  unit: number
}
/** Крупнее полутора раз снимок не растягиваем. */
export function fitShot({ w, h }: DraftShot, width: number, height: number): PadSize {
  const share = Math.min(width / w, height / h, 1.5)
  return { width: Math.round(w * share), height: Math.round(h * share), unit: 1 / share }
}

/** Снимок, на котором рисуют. Один и тот же в форме и во весь экран. */
export function MarkPad({ shot, size }: { shot: DraftShot; size: PadSize }) {
  const { t } = useI18n()
  const marks = useDraft((draft) => draft.marks)
  const { unit, ...place } = size
  const { live, ...pointer } = useDrawing(shot, unit)
  return (
    <div className={styles['pad']} style={place} {...pointer}>
      <img src={shot.url} alt={t('Снимок страницы')} draggable={false} />
      <svg
        viewBox={`0 0 ${shot.w} ${shot.h}`}
        aria-hidden="true"
        dangerouslySetInnerHTML={{ __html: drawMarks(marks, shot, unit, live) }}
      />
    </div>
  )
}

/** Обвели: линия. Почти не сдвинули палец: кружок. */
function useDrawing({ w, h }: DraftShot, unit: number) {
  const line = useRef<Spot[] | null>(null)
  const [live, setLive] = useState<Spot[] | null>(null)
  const draw = (spots: Spot[] | null) => {
    line.current = spots
    setLive(spots)
  }
  const spotOf = ({ currentTarget, clientX, clientY }: PointerEvent): Spot => {
    const { left, top } = currentTarget.getBoundingClientRect()
    const within = (value: number, most: number) => Math.round(Math.min(most, Math.max(0, value * unit)))
    return [within(clientX - left, w), within(clientY - top, h)]
  }
  const finish = (spots: Spot[]) => {
    const [left, top, right, bottom] = frameOf({ pts: spots }, unit)
    const isTap = Math.max(right - left, bottom - top) < 10 * unit || spots.length < 3
    const [x, y] = spots[0]!
    const mark: Mark = isTap ? { x, y } : { pts: spots }
    addMark(mark, isTap ? [x, y] : [(left + right) / 2, (top + bottom) / 2])
  }
  return {
    live,
    onPointerDown: (event: PointerEvent) => {
      if (event.button || line.current) return
      event.preventDefault()
      try {
        event.currentTarget.setPointerCapture(event.pointerId)
      } catch {
        // Палец уже убрали.
      }
      draw([spotOf(event)])
    },
    onPointerMove: (event: PointerEvent) => {
      const last = line.current?.at(-1)
      if (!last) return
      const spot = spotOf(event)
      if (Math.hypot(spot[0] - last[0], spot[1] - last[1]) > 3 * unit) draw([...line.current!, spot])
    },
    onPointerCancel: () => draw(null),
    onPointerUp: () => {
      const spots = line.current
      draw(null)
      if (spots) finish(spots)
    },
  }
}
