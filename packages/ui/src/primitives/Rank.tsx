import type { CSSProperties } from 'react'
import { cx } from '../cx.ts'
import styles from './Rank.module.css'

/** Последний камень особенный: навык проверен в своей партии. */
const OWN = 3

export interface RankProps {
  label: string
  level: number
  max: number
  /** Сколько пройдено до следующего камня, от 0 до 1. */
  part?: number
  /** Было столько камней: новые лягут на глазах. */
  from?: number
}

export function Rank({ label, level, max, part = 0, from }: RankProps) {
  return (
    <i
      className={cx(styles['rank'], max <= OWN && styles['short'])}
      role="img"
      aria-label={label}
      title={label}
    >
      {Array.from({ length: max }, (_, i) => {
        const on = i < level
        const partial = i === level && part > 0
        const look = [
          on && styles['on'],
          partial && styles['part'],
          i === OWN && styles['own'],
          on && from !== undefined && i >= from && styles['new'],
        ]
        const style = partial ? ({ '--part': `${Math.round(part * 100)}%` } as CSSProperties) : undefined
        return <b key={i} className={cx(...look)} style={style} />
      })}
    </i>
  )
}
