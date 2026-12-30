import { useI18n } from '@tropa/i18n'
import { cx } from '@tropa/ui'
import { type PointerEvent, type RefObject, useId, useLayoutEffect, useRef, useState } from 'react'
import {
  countTicks,
  type Dot,
  dotsOf,
  heightAt,
  leadTicks,
  missesOf,
  scaleOf,
  type Size,
  worstOf,
} from './graph.ts'
import styles from './Graph.module.css'
import type { StudySession } from './session.ts'
import { twigAt } from './tree.ts'

/** Место под линией. До первого замера ноль. */
function useSize(place: RefObject<HTMLElement | null>): Size {
  const [size, setSize] = useState<Size>({ width: 0, height: 0 })
  useLayoutEffect(() => {
    const host = place.current!
    const measure = () => setSize({ width: host.clientWidth, height: host.clientHeight })
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(host)
    return () => observer.disconnect()
  }, [place])
  return size
}

/** Счёт по ходам ветки: выше черты впереди чёрные. Нажатием и протяжкой переходят к ходу. */
export function Graph({ session }: { session: StudySession }) {
  const { t } = useI18n()
  const { tree, at, leads } = session.use()
  const plot = useRef<HTMLDivElement>(null)
  const size = useSize(plot)
  const { line } = session
  const steps = line.map((id) => ({ id, by: twigAt(tree, id).move?.color ?? null }))
  const dots = dotsOf(steps, leads)
  const scale = scaleOf(steps, leads)
  const last = Math.max(1, line.length - 1)
  const here = line.indexOf(at)
  const seek = (event: PointerEvent<HTMLElement>) => {
    if (!event.buttons) return
    // На промах попадают точно, даже если ходы стоят тесно.
    const miss = event.type === 'pointerdown' && (event.target as HTMLElement).dataset['miss']
    const { left, width } = plot.current!.getBoundingClientRect()
    const share = Math.max(0, Math.min(1, (event.clientX - left) / width))
    const id = miss ? Number(miss) : line[Math.round(share * last)]!
    if (id !== at) session.goTo(id)
  }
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
      <div className={styles['side']}>
        {leadTicks(scale, leads.get(at), size.height).map(({ value, at: top }, i) => (
          <span key={value} className={cx(!i && leads.has(at) && styles['now'])} style={{ top }}>
            {value !== 0 && <i data-color={value > 0 ? 'B' : 'W'} />}
            {Math.abs(value)}
          </span>
        ))}
      </div>
      <div ref={plot} className={styles['plot']}>
        <Curve dots={dots} even={heightAt(0, scale) * 100} />
        <i className={styles['here']} style={{ left: `${(here / last) * 100}%` }} />
        <Misses dots={worstOf(dots)} size={size} />
      </div>
      <div className={styles['foot']}>
        {countTicks(last, here, size.width).map(({ value, at: left }, i) => (
          <span key={value} className={cx(!i && styles['now'])} style={{ left }}>
            {value}
          </span>
        ))}
      </div>
    </div>
  )
}

/** even: на какой высоте поровну. */
function Curve({ dots, even }: { dots: readonly Dot[]; even: number }) {
  const fill = useId()
  const path = dots.map(({ x, y }) => `${x * 100} ${y * 100}`).join('L')
  const ends = [dots[0], dots.at(-1)].map((dot) => (dot?.x ?? 0) * 100)
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
      <linearGradient id={fill} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="100">
        <stop className={styles['black']} offset={`${even}%`} />
        <stop className={styles['white']} offset={`${even}%`} />
      </linearGradient>
      {path && <path d={`M${ends[0]} ${even}L${path}L${ends[1]} ${even}Z`} fill={`url(#${fill})`} />}
      <path className={styles['middle']} d={`M0 ${even}H100`} />
      {path && <path className={styles['line']} d={`M${path}`} />}
    </svg>
  )
}

/** Промахи: камень того, кто ошибся, а у главных ещё и сколько очков ушло. */
function Misses({ dots, size }: { dots: readonly Dot[]; size: Size }) {
  const { t } = useI18n()
  const named = ({ count, lost }: Dot) => t('Ход {k}: потеряно ≈{n}', { k: count, n: Math.round(lost) })
  return (
    <>
      {dots.map((dot) => (
        <i
          key={dot.id}
          className={styles['miss']}
          data-miss={dot.id}
          data-color={dot.by}
          title={named(dot)}
          style={{ left: `${dot.x * 100}%`, top: `${dot.y * 100}%` }}
        />
      ))}
      {missesOf(dots, size).map(({ dot, left, top }) => (
        <b key={dot.id} data-miss={dot.id} title={named(dot)} style={{ left, top }}>
          −{Math.round(dot.lost)}
        </b>
      ))}
    </>
  )
}
