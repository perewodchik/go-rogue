import { cx } from '../cx.ts'
import styles from './StepDots.module.css'

export interface StepDotsProps {
  /** Для диктора: «Шаг 2 из 7». */
  label: string
  /** Какой шаг идёт, считая с нуля. */
  at: number
  count: number
  className?: string
}

export function StepDots({ label, at, count, className }: StepDotsProps) {
  const look = (i: number) => (i < at ? styles['done'] : i === at ? styles['now'] : undefined)
  return (
    <div className={cx(styles['steps'], className)} role="img" aria-label={label}>
      {Array.from({ length: count }, (_, i) => (
        <i key={i} className={look(i)} />
      ))}
    </div>
  )
}
