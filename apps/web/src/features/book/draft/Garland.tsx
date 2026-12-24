// Верёвка с листками. Она провисает к середине, и листки висят по ней.
import { cx, useWidth } from '@tropa/ui'
import { type CSSProperties, type ReactNode, useRef } from 'react'
import styles from './Garland.module.css'

/** Ширина листка с промежутком и провис верёвки посередине. */
const STEP = { roomy: 212, tight: 166 }
const SAG = 20

export interface Hung {
  key: string
  /** Цвет прищепки: чей это листок. */
  color: string
  sheet: ReactNode
}
export function Garland({ items, label }: { items: Hung[]; label: string }) {
  const place = useRef<HTMLDivElement>(null)
  const width = useWidth(place)
  const columns = Math.max(2, Math.floor(width / (width < 560 ? STEP.tight : STEP.roomy)))
  const rows = evenRows(items, columns)
  return (
    <div ref={place} className={styles['garland']} style={{ '--columns': columns } as CSSProperties}>
      {width > 0 &&
        rows.map((row, i) => (
          <div key={i} className={styles['row']}>
            <Rope />
            <ul aria-label={label}>
              {row.map(({ key, color, sheet }, at) => (
                <li
                  key={key}
                  style={
                    {
                      '--drop': `${sagAt(0.5 + (at + 0.5 - row.length / 2) / columns)}px`,
                      '--peg': color,
                    } as CSSProperties
                  }
                >
                  <i className={styles['peg']} />
                  {sheet}
                </li>
              ))}
            </ul>
          </div>
        ))}
    </div>
  )
}

/** Листков на верёвках поровну: последний не висит один. */
function evenRows<Item>(items: Item[], columns: number): Item[][] {
  const count = Math.ceil(items.length / columns)
  const start = (row: number) => Math.ceil((row * items.length) / count)
  return Array.from({ length: count }, (_, row) => items.slice(start(row), start(row + 1)))
}

/** Насколько верёвка опустилась. part: доля пути от одного гвоздя до другого. */
const sagAt = (part: number): number => Math.round(4 * SAG * part * (1 - part))

const Rope = () => (
  <svg className={styles['rope']} viewBox={`0 0 100 ${SAG}`} preserveAspectRatio="none" aria-hidden="true">
    <path d={`M0 0Q50 ${2 * SAG} 100 0`} vectorEffect="non-scaling-stroke" />
  </svg>
)

/** Листок, который снимают с верёвки. */
export const sheetClass = (...more: (string | false | undefined)[]) => cx(styles['sheet'], ...more)
