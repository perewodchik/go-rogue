import type { CSSProperties } from 'react'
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
  /** По полосе ходят. reach: самый дальний шаг, до которого дошли, дальше него нажать нельзя. */
  walk?: { reach: number; labelOf(step: number): string; go(step: number): void }
}

const share = (done: number, count: number) => `${(Math.min(done, count) / count) * 100}%`

/** Полоса прогресса: одна сплошная, без делений. Заполняется с каждым пройденным шагом. */
export function StepBar({ label, at, count, solved, className, walk }: StepBarProps) {
  const done = solved ? solved.length : at
  const reach = Math.max(done, walk?.reach ?? 0)
  const full = { '--done': share(done, count), '--reach': share(reach, count) } as CSSProperties
  return (
    <div
      className={cx(styles['bar'], className)}
      style={full}
      role={walk ? 'group' : 'img'}
      aria-label={label}
      data-done={done}
    >
      {walk &&
        Array.from({ length: count }, (_, i) =>
          i <= walk.reach && i !== at ? (
            <button key={i} type="button" aria-label={walk.labelOf(i)} onClick={() => walk.go(i)} />
          ) : (
            <i key={i} />
          ),
        )}
    </div>
  )
}
