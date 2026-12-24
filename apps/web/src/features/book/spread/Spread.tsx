// Раскрытая книга, одна для записок и учебника: строка навигации, закладки, обложка и страницы.
import { cx } from '@tropa/ui'
import type { ReactNode } from 'react'
import styles from './Spread.module.css'

interface SpreadProps {
  book: 'notes' | 'manual'
  /** Строка над книгой: она не принадлежит ни одной странице. */
  bar: ReactNode
  tabs?: ReactNode
  /** Левая страница. Нет её: книга показана одной страницей. */
  left?: ReactNode
  right?: ReactNode
}
export function Spread({ book, bar, tabs, left, right }: SpreadProps) {
  return (
    <div
      className={cx(
        styles['spread'],
        styles[book],
        !!tabs && styles['tabbed'],
        !!left && !!right && styles['open'],
      )}
    >
      <div className={styles['bar']}>{bar}</div>
      <div className={styles['volume']}>
        <div className={styles['cover']} />
        {tabs}
        <div className={styles['leaves']}>
          {left && <div className={cx(styles['leaf'], styles['left'])}>{left}</div>}
          {right && <div className={cx(styles['leaf'], styles['right'])}>{right}</div>}
        </div>
      </div>
    </div>
  )
}
