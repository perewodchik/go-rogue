import { type ReactNode, useLayoutEffect, useRef, useState } from 'react'
import { cx } from '../cx.ts'
import styles from './Columns.module.css'

export interface ColumnsProps {
  /** От какой ширины сколько столбцов: [[1100, 3], [680, 2]]. Уже последней: один. */
  widths: readonly (readonly [from: number, count: number])[]
  items: readonly ReactNode[]
  className?: string
}

/** Карточки столбцами. Порядок сохраняется: первый столбец читают до конца, потом второй. */
export function Columns({ widths, items, className }: ColumnsProps) {
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  useLayoutEffect(() => {
    const measure = () => setWidth(box.current!.clientWidth)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(box.current!)
    return () => observer.disconnect()
  }, [])
  const count = widths.find(([from]) => width >= from)?.[1] ?? 1
  const each = Math.floor(items.length / count)
  const columns = Array.from({ length: count }, (_, i) =>
    items.slice(i * each, i === count - 1 ? undefined : (i + 1) * each),
  )
  return (
    <div ref={box} className={cx(styles['columns'], className)}>
      {columns.map((column, i) => (
        <div key={i}>{column}</div>
      ))}
    </div>
  )
}
