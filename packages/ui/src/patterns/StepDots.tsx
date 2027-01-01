import { cx } from '../cx.ts'
import { Icon } from '../icons/Icon.tsx'
import styles from './StepDots.module.css'

export interface StepDotsProps {
  /** Для диктора: «Шаг 2 из 7». */
  label: string
  /** Какой шаг идёт, считая с нуля. */
  at: number
  count: number
  /** Столько первых шагов решено: у них галочка. */
  solved?: number
  className?: string
  /** Всегда в одну строку: сколько бы ни было шагов, кружки уменьшаются. */
  oneLine?: boolean
  /** По кружкам ходят. reach: самый дальний шаг, до которого дошли, дальше него нажать нельзя. */
  walk?: { reach: number; labelOf(step: number): string; go(step: number): void }
}

/** Больше стольких в одну строку встают только мелкие. Нажимаемые не мельчим: в них попадают пальцем. */
const FIT = 12

export function StepDots({ label, at, count, solved = 0, className, oneLine, walk }: StepDotsProps) {
  const reach = walk?.reach ?? at
  const look = (i: number) => {
    if (i === at) return cx(styles['now'], i < solved && styles['solved'])
    if (i < at || i < reach) return styles['done']
    return i === reach ? styles['open'] : undefined
  }
  return (
    <div
      className={cx(
        styles['steps'],
        count > FIT && !walk && styles['many'],
        oneLine && styles['line'],
        className,
      )}
      role={walk ? 'group' : 'img'}
      aria-label={label}
    >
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
          <i key={i} className={look(i)}>
            {i < solved && <Icon name="tick" />}
          </i>
        ),
      )}
    </div>
  )
}
