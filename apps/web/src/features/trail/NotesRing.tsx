import { cx } from '@tropa/ui'
import type { CSSProperties } from 'react'
import styles from './Stone.module.css'

const WIDTH = 8
/** Просвет между дугами, пиксели. */
const GAP = 4

/**
 * Кольцо вокруг портрета: дуга на каждую записку соперника. Собранные закрашены и ложатся по очереди,
 * полное кольцо становится золотым, и по нему пробегает блик.
 */
export function NotesRing({ have, all, r }: { have: number; all: number; r: number }) {
  const radius = r - WIDTH / 2
  const part = 360 / all
  const gap = all > 1 ? (GAP / (2 * Math.PI * radius)) * 360 : 0
  const arc = (length: number) => ({ r: radius, pathLength: 360, strokeDasharray: `${length} 360` })
  return (
    <svg
      className={cx(styles['notesRing'], have === all && styles['whole'])}
      viewBox={`${-r} ${-r} ${2 * r} ${2 * r}`}
      strokeWidth={WIDTH}
      aria-hidden="true"
    >
      <circle r={radius} className={styles['groove']} strokeWidth={WIDTH + 2} />
      {Array.from({ length: all }, (_, i) => (
        <circle
          key={i}
          {...arc(part - gap)}
          transform={`rotate(${i * part + gap / 2 - 90})`}
          className={cx(i < have && styles['collected'])}
          style={{ '--arc': part - gap, '--turn': i } as CSSProperties}
        />
      ))}
      {have === all && <circle {...arc(34)} className={styles['glint']} />}
    </svg>
  )
}
