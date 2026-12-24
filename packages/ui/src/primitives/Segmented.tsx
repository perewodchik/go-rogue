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
  /** Пояснение при наведении, если надпись читается и сама. */
  title?: string
}
export interface SegmentedProps<Value> {
  label: string
  options: readonly Option<Value>[]
  value: Value
  onChange(value: NoInfer<Value>): void
  /** fill растягивает на всю строку, equal делит её на две равные части. */
  width?: 'fill' | 'equal'
  /** Выбирают, что показать ниже, а не значение. Для диктора это вкладки. */
  tabs?: boolean
  className?: string
}

/** Выбор одного из нескольких. */
export function Segmented<Value extends string | number | boolean>({
  label,
  options,
  value,
  onChange,
  width,
  tabs,
  className,
}: SegmentedProps<Value>) {
  return (
    <div
      className={cx(styles['segmented'], width && styles[width], className)}
      role={tabs ? 'tablist' : 'radiogroup'}
      aria-label={label}
      onKeyDown={moveByArrows}
    >
      {options.map((option) => (
        <button
          key={String(option.value)}
          type="button"
          role={tabs ? 'tab' : 'radio'}
          aria-checked={tabs ? undefined : option.value === value}
          aria-selected={tabs ? option.value === value : undefined}
          aria-label={option.hint}
          title={option.hint ?? option.title}
          disabled={option.disabled}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
