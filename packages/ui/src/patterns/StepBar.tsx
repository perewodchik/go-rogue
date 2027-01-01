import { cx } from '../cx.ts'
import styles from './StepBar.module.css'

export interface StepBarProps {
  /** Для диктора: «Шаг 2 из 7». */
  label: string
  /** Какой шаг идёт, считая с нуля. */
  at: number
  count: number
  /** Какие шаги решены. При повторе ошибок решённые есть и дальше текущего. */
  solved?: readonly number[]
  className?: string
  /** По делениям ходят. reach: самый дальний шаг, до которого дошли, дальше него нажать нельзя. */
  walk?: { reach: number; labelOf(step: number): string; go(step: number): void }
}

/** Шкала прогресса во всю ширину: у каждого шага своё деление, и длинный ряд её не раздувает. */
export function StepBar({ label, at, count, solved = [], className, walk }: StepBarProps) {
  const reach = walk?.reach ?? at
  const look = (i: number) => {
    if (solved.includes(i)) return cx(styles['solved'], i === at && styles['now'])
    if (i === at) return styles['now']
    if (i < at || i < reach) return styles['done']
    return i === reach ? styles['open'] : undefined
  }
  return (
    <div className={cx(styles['bar'], className)} role={walk ? 'group' : 'img'} aria-label={label}>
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
          <i key={i} className={look(i)} data-solved={solved.includes(i) || undefined} />
        ),
      )}
    </div>
  )
}
