import { Icon } from '../icons/Icon.tsx'
import { cx } from '../cx.ts'
import styles from './StepStones.module.css'

export interface StepStonesProps {
  /** Для диктора: «Шаг 2 из 7». */
  label: string
  /** Какой шаг идёт, считая с нуля. */
  at: number
  count: number
  className?: string
  /** По камням ходят. reach: самый дальний шаг, до которого дошли, дальше него нажать нельзя. */
  walk?: { reach: number; labelOf(step: number): string; go(step: number): void }
}

/** Больше стольких камней с номерами в строку телефона не встаёт: остальные становятся бусинами. */
const ROOMY = 8

/** Шаги камнями на одной линии: пройденные с галочкой, нынешний цветной, впереди пустые кольца. */
export function StepStones({ label, at, count, className, walk }: StepStonesProps) {
  const reach = Math.max(at, walk?.reach ?? 0)
  const look = (i: number) =>
    i === at ? 'now' : i < reach || (i === reach && i < at) ? 'done' : i === reach ? 'open' : 'ahead'
  return (
    <div
      className={cx(styles['stones'], count > ROOMY && styles['beads'], className)}
      role={walk ? 'group' : 'img'}
      aria-label={label}
      data-at={at}
    >
      {Array.from({ length: count }, (_, i) => {
        const state = look(i)
        const face = <b>{state === 'done' ? <Icon name="tick" /> : i + 1}</b>
        return walk && i <= reach && i !== at ? (
          <button
            key={i}
            type="button"
            data-look={state}
            title={walk.labelOf(i)}
            aria-label={walk.labelOf(i)}
            onClick={() => walk.go(i)}
          >
            {face}
          </button>
        ) : (
          <i key={i} data-look={state} aria-hidden>
            {face}
          </i>
        )
      })}
    </div>
  )
}
