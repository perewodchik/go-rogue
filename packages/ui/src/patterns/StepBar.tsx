import type { CSSProperties } from 'react'
import { cx } from '../cx.ts'
import styles from './StepBar.module.css'

export interface StepBarProps {
  /** Для диктора: «Шаг 2 из 7». */
  label: string
  /** Сколько шагов засчитано. */
  done: number
  count: number
  className?: string
}

/** Тонкая полоса прогресса по краю листа. Только показывает: по шагам ходят в StepStones. */
export const StepBar = ({ label, done, count, className }: StepBarProps) => (
  <div
    className={cx(styles['bar'], className)}
    style={{ '--done': `${(Math.min(done, count) / count) * 100}%` } as CSSProperties}
    role="img"
    aria-label={label}
    data-done={done}
  />
)
