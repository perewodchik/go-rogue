import { otherColor } from '@tropa/go'
import { cx, StoneDot } from '@tropa/ui'
import type { ReactNode } from 'react'
import { clockText } from '../../../table/index.ts'
import styles from './Panel.module.css'
import { isHurry, type PlateData } from './sides.ts'
import { PERIOD } from './use-clocks.ts'

interface PlateProps {
  plate: PlateData
  /** Лицо вместо камня, камень тогда в углу. */
  face?: ReactNode
  /** Важное, для которого нет своей строки: встаёт на место имени. */
  words?: string
}
/** Игрок: камень, имя, сила, снятые камни и часы. Высота не меняется, что бы ни случилось. */
export function Plate({ plate, face, words }: PlateProps) {
  const { color, name, rank, captured, status, clock, active } = plate
  const taken = `Снято камней: ${captured}`
  return (
    <div
      className={cx(styles['plate'], active && styles['active'], isHurry(plate) && styles['hurry'])}
      data-side={color}
    >
      <span className={cx(styles['who'], !!face && styles['hasFace'])}>
        {face}
        <StoneDot color={color} className={styles['stone']} />
      </span>
      {words ? (
        <p className={styles['words']} role="status">
          {words}
        </p>
      ) : (
        <div className={styles['name']}>
          <b>{name}</b>
          <span className={styles['facts']}>
            {rank && <span>{rank}</span>}
            <span className={styles['taken']} title={taken} aria-label={taken}>
              <StoneDot color={otherColor(color)} />
              {captured}
            </span>
          </span>
        </div>
      )}
      {clock ? (
        <span className={styles['clock']}>
          <small title={`Бё-ёми: ${clock.periods} по ${PERIOD} секунд`}>
            {clock.periods}×{PERIOD}
          </small>
          <time>{clockText(clock.left)}</time>
        </span>
      ) : (
        status && <em>{status}</em>
      )}
    </div>
  )
}
