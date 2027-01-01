import { useI18n } from '@tropa/i18n'
import { type KeyboardEvent, type PointerEvent, useRef, useState } from 'react'
import { readText, writeText } from '../../../platform/index.ts'
import { openForm } from '../core/window.ts'
import styles from './Feedback.module.css'

/** Палец дрогнул: это ещё нажатие. */
const SLACK = 6
const STEP = 0.05
/** Доля высоты экрана: сверху и снизу остаются полосы кнопок. */
const within = (place: number) => Math.min(0.84, Math.max(0.14, place))
/** За столом своё место: оно ниже доски, чтобы не закрывать крайнюю линию. */
const spotOf = (isAtTable: boolean) =>
  isAtTable ? { key: 'tropa.tail-table', usual: 0.8 } : { key: 'tropa.tail', usual: 0.62 }

/** Телефон: хвостик замечаний у правого края. Его водят вверх и вниз, нажатие открывает форму. */
export function Tail({ isAtTable }: { isAtTable: boolean }) {
  const { key, usual } = spotOf(isAtTable)
  const { t } = useI18n()
  const [place, setPlace] = useState(() => within(Number(readText(key)) || usual))
  const grip = useRef<{ from: number; place: number; isMoved: boolean } | null>(null)
  const settle = (next: number) => {
    setPlace(next)
    writeText(key, next.toFixed(3))
  }
  const onPointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId)
    grip.current = { from: event.clientY, place, isMoved: false }
  }
  const onPointerMove = ({ clientY }: PointerEvent) => {
    const held = grip.current
    if (!held) return
    const shift = clientY - held.from
    held.isMoved ||= Math.abs(shift) > SLACK
    if (held.isMoved) setPlace(within(held.place + shift / innerHeight))
  }
  const onPointerUp = () => grip.current?.isMoved && settle(place)
  const onKeyDown = (event: KeyboardEvent) => {
    const by = { ArrowUp: -STEP, ArrowDown: STEP }[event.key]
    if (!by) return
    event.preventDefault()
    settle(within(place + by))
  }
  const onClick = () => {
    const isMoved = grip.current?.isMoved
    grip.current = null
    if (!isMoved) openForm()
  }
  return (
    <button
      type="button"
      className={styles['tail']}
      style={{ top: `${place * 100}%` }}
      aria-label={t('Замечание')}
      {...{ onPointerDown, onPointerMove, onPointerUp, onKeyDown, onClick }}
      onPointerCancel={() => (grip.current = null)}
    />
  )
}
