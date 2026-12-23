import { cx } from '../cx.ts'
import styles from './Chips.module.css'

/** Короткие сведения одной строкой: условия партии, сила, счёт. Пустые пропускаются. */
export function Chips({ items, className }: { items: readonly string[]; className?: string }) {
  return (
    <span className={cx(styles['chips'], className)}>
      {items.filter(Boolean).map((item) => (
        <span key={item}>{item}</span>
      ))}
    </span>
  )
}
