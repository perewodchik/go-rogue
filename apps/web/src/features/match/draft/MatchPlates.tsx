import { otherColor } from '@tropa/go'
import { cx, StoneDot } from '@tropa/ui'
import { clockText } from '../../../table/index.ts'
import styles from './Panel.module.css'
import { isHurry, type PlateData } from './sides.ts'
import { PERIOD } from './use-clocks.ts'

/** Два игрока рядом: имя, часы, сила, снятые камни. Высота не меняется, что бы ни случилось. */
export function MatchPlates({ plates }: { plates: readonly PlateData[] }) {
  return (
    <div className={styles['plates']} data-part>
      {plates.map((plate) => (
        <Plate key={plate.color} {...plate} />
      ))}
    </div>
  )
}

function Plate(plate: PlateData) {
  const { color, name, rank, captured, status, clock, active } = plate
  const taken = `Снято камней: ${captured}`
  return (
    <div
      className={cx(styles['plate'], active && styles['active'], isHurry(plate) && styles['hurry'])}
      data-side={color}
    >
      <StoneDot color={color} className={styles['stone']} />
      <b>{name}</b>
      {clock ? <time>{clockText(clock.left)}</time> : <em>{status}</em>}
      <span className={styles['facts']}>
        {rank && <span>{rank}</span>}
        <span className={styles['taken']} title={taken} aria-label={taken}>
          <StoneDot color={otherColor(color)} />
          {captured}
        </span>
      </span>
      {clock && (
        <small title={`Бё-ёми: ${clock.periods} по ${PERIOD} секунд`}>
          {clock.periods}×{PERIOD}
        </small>
      )}
    </div>
  )
}
