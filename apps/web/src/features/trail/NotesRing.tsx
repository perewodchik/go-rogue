import { cx } from '@tropa/ui'
import styles from './Stone.module.css'

/** Просвет между дугами, градусы. */
const GAP = 26
const WIDTH = 6

/** Кольцо по краю портрета: дуга на каждую записку соперника, собранные закрашены. */
export function NotesRing({ have, all, r }: { have: number; all: number; r: number }) {
  const radius = r - WIDTH / 2 - 1
  const part = 360 / all
  const gap = all > 1 ? GAP : 0
  return (
    <svg className={styles['notesRing']} viewBox={`${-r} ${-r} ${2 * r} ${2 * r}`} aria-hidden="true">
      {Array.from({ length: all }, (_, i) => (
        <circle
          key={i}
          r={radius}
          pathLength={360}
          strokeWidth={WIDTH}
          strokeDasharray={`${part - gap} 360`}
          transform={`rotate(${i * part + gap / 2 - 90})`}
          className={cx(i < have && styles['collected'])}
        />
      ))}
    </svg>
  )
}
