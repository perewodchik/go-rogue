import { cx } from '../cx.ts'
import styles from './StepDots.module.css'

export interface StepDotsProps {
  /** Для диктора: «Шаг 2 из 7». */
  label: string
  /** Какой шаг идёт, считая с нуля. */
  at: number
  count: number
  className?: string
  /** По кружкам ходят. reach: самый дальний шаг, до которого дошли, дальше него нажать нельзя. */
  walk?: { reach: number; labelOf(step: number): string; go(step: number): void }
}

export function StepDots({ label, at, count, className, walk }: StepDotsProps) {
  const reach = walk?.reach ?? at
  const look = (i: number) => {
    if (i === at) return styles['now']
    if (i < at || i < reach) return styles['done']
    return i === reach ? styles['open'] : undefined
  }
  return (
    <div className={cx(styles['steps'], className)} role={walk ? 'group' : 'img'} aria-label={label}>
      {Array.from({ length: count }, (_, i) =>
        walk && i <= reach && i !== at ? (
          <button
            key={i}
            type="button"
            className={look(i)}
            aria-label={walk.labelOf(i)}
            onClick={() => walk.go(i)}
          />
        ) : (
          <i key={i} className={look(i)} />
        ),
      )}
    </div>
  )
}
