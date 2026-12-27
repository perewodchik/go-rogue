// Компактные, ровные карточки игроков: всегда показывают имя, ранг, пленников и часы без резких скачков.
import { type Color, otherColor } from '@tropa/go'
import { cx, StoneDot } from '@tropa/ui'
import styles from './SimStage.module.css'

export interface PlateData {
  color: Color
  name: string
  rank: string
  captured: number
  time?: string
  extra?: string
  low?: boolean
  status?: string
  active: boolean
}

export function MatchPlates({ plates }: { plates: readonly [PlateData, PlateData] }) {
  return (
    <div className={styles['mPlates']}>
      {plates.map((plate) => (
        <div
          key={plate.color}
          className={cx(styles['mPlate'], plate.active && styles['mActive'], plate.low && styles['mLow'])}
        >
          <div className={styles['mTop']}>
            <StoneDot color={plate.color} />
            <b>{plate.name}</b>
            {plate.time ? (
              <time>{plate.time}</time>
            ) : (
              plate.status && <em className={styles['mStat']}>{plate.status}</em>
            )}
          </div>
          <div className={styles['mSub']}>
            <span>{plate.rank}</span>
            <span className={styles['mCap']} title={`Снято камней: ${plate.captured}`}>
              <StoneDot color={otherColor(plate.color)} />
              {plate.captured}
            </span>
            {plate.extra && <small>{plate.extra}</small>}
          </div>
        </div>
      ))}
    </div>
  )
}
