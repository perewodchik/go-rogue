import type { ReactNode } from 'react'
import { cx } from '../cx.ts'
import { moveByArrows } from './arrow-keys.ts'
import styles from './Segmented.module.css'

export interface Option<Value> {
  value: Value
  label: ReactNode
  disabled?: boolean
  /** Подпись для диктора, если надпись короче смысла. */
  hint?: string
}
export interface SegmentedProps<Value> {
  label: string
  options: readonly Option<Value>[]
  value: Value
  onChange(value: NoInfer<Value>): void
  /** fill растягивает на всю строку, equal делит её на две равные части. */
  width?: 'fill' | 'equal'
  className?: string
}

/** Выбор одного из нескольких. */
export function Segmented<Value extends string | number | boolean>({
  label,
  options,
  value,
  onChange,
  width,
  className,
}: SegmentedProps<Value>) {
  return (
    <div
      className={cx(styles['segmented'], width && styles[width], className)}
      role="radiogroup"
      aria-label={label}
      onKeyDown={moveByArrows}
    >
      {options.map((option) => (
        <button
          key={String(option.value)}
          type="button"
          role="radio"
          aria-checked={option.value === value}
          aria-label={option.hint}
          title={option.hint}
          disabled={option.disabled}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
