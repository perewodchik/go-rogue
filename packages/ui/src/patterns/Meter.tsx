import type { CSSProperties } from 'react'
import { cx } from '../cx.ts'
import styles from './Meter.module.css'

export interface MeterProps {
  done: number
  of: number
  className?: string
}

/** Сколько сделано, полоской. Число пишут рядом словами, поэтому для диктора её нет. */
export function Meter({ done, of, className }: MeterProps) {
  const part = of ? Math.min(1, done / of) : 0
  return (
    <span
      className={cx(styles['meter'], className)}
      style={{ '--part': `${part * 100}%` } as CSSProperties}
      aria-hidden="true"
    />
  )
}
