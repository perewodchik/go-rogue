import { cx } from '@tropa/ui'
import type { PointerEvent } from 'react'
import { flipFrom, grab, type Turn } from './flip.ts'
import styles from './Spread.module.css'

/** Меньше этого мышь не сдвинулась: уголок просто нажали. */
const STILL = 5

/**
 * Уголок страницы: за него лист тянут мышью, а нажатие перелистывает сразу.
 * С клавиатуры листают стрелки у краёв.
 */
export function Corner({ by, turn }: { by: 1 | -1; turn: Turn }) {
  const take = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button) return
    event.preventDefault()
    const corner = event.currentTarget
    const from = event.clientX
    let sheet: ReturnType<typeof grab> | undefined
    const drag = ({ clientX }: { clientX: number }) => {
      if (!sheet && Math.abs(clientX - from) < STILL) return
      sheet ??= grab(corner, by, turn, from)
      sheet.move(clientX)
    }
    const stop = new AbortController()
    const { signal } = stop
    corner.setPointerCapture(event.pointerId)
    corner.addEventListener('pointermove', drag, { signal })
    corner.addEventListener(
      'pointerup',
      () => {
        stop.abort()
        if (sheet) sheet.drop()
        else flipFrom(corner, by, turn)
      },
      { signal },
    )
    corner.addEventListener(
      'pointercancel',
      () => {
        stop.abort()
        sheet?.cancel()
      },
      { signal },
    )
  }
  return (
    <div
      className={cx(styles['corner'], by > 0 ? styles['ahead'] : styles['behind'])}
      data-corner={by > 0 ? 'onward' : 'back'}
      onPointerDown={take}
      aria-hidden="true"
    />
  )
}
