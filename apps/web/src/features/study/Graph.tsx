import { useI18n } from '@tropa/i18n'
import { type PointerEvent, useId } from 'react'
import { BLUNDER, dotsOf } from './graph.ts'
import styles from './Graph.module.css'
import type { StudySession } from './session.ts'
import { twigAt } from './tree.ts'

/** Счёт по ходам ветки: выше середины впереди чёрные. Нажатием и протяжкой переходят к ходу. */
export function Graph({ session }: { session: StudySession }) {
  const { t } = useI18n()
  const { tree, at, leads } = session.use()
  const fill = useId()
  const { line } = session
  const dots = dotsOf(
    line.map((id) => ({ id, by: twigAt(tree, id).move?.color ?? null })),
    leads,
  )
  const last = Math.max(1, line.length - 1)
  const here = line.indexOf(at)
  const seek = (event: PointerEvent<HTMLElement>) => {
    if (!event.buttons) return
    const { left, width } = event.currentTarget.getBoundingClientRect()
    const share = Math.max(0, Math.min(1, (event.clientX - left) / width))
    const id = line[Math.round(share * last)]!
    if (id !== at) session.goTo(id)
  }
  const path = dots.map(({ x, y }) => `${x * 100} ${y * 100}`).join('L')
  const ends = [dots[0], dots.at(-1)].map((dot) => (dot?.x ?? 0) * 100)
  return (
    <div
      className={styles['graph']}
      role="slider"
      tabIndex={0}
      aria-label={t('График счёта')}
      aria-valuemin={0}
      aria-valuemax={line.length - 1}
      aria-valuenow={here}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId)
        seek(event)
      }}
      onPointerMove={seek}
    >
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
        <linearGradient id={fill} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="100">
          <stop className={styles['black']} offset="50%" />
          <stop className={styles['white']} offset="50%" />
        </linearGradient>
        {path && <path d={`M${ends[0]} 50L${path}L${ends[1]} 50Z`} fill={`url(#${fill})`} />}
        <path className={styles['middle']} d="M0 50H100" />
        {path && <path className={styles['line']} d={`M${path}`} />}
      </svg>
      <i className={styles['here']} style={{ left: `${(here / last) * 100}%` }} />
      {dots
        .filter(({ lost }) => lost >= BLUNDER)
        .map(({ id, x, y }) => (
          <i key={id} className={styles['blunder']} style={{ left: `${x * 100}%`, top: `${y * 100}%` }} />
        ))}
    </div>
  )
}
