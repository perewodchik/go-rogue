// Раскрытая книга, одна для записок и учебника: строка навигации, закладки, обложка и две равные страницы.
import { cx } from '@tropa/ui'
import type { ReactNode } from 'react'
import { TrailBack } from '../TrailBack.tsx'
import styles from './Spread.module.css'
import { useTurn } from './use-turn.ts'

interface SpreadProps {
  book: 'notes' | 'manual'
  /** Который это разворот в книге, с нуля: от него номера страниц и куда перелистывать. */
  at: number
  /** Который разворот одной длинной страницы. Номера у них общие, а лист переворачивается. */
  leaf?: number
  /** Строка над книгой: она не принадлежит ни одной странице. */
  bar: ReactNode
  tabs?: ReactNode
  /** Левая страница. Нет её: книга показана одной страницей. */
  left?: ReactNode
  right?: ReactNode
  /** Лежит сразу на обеих страницах. Сгиб посередине, раскладка обходит его сама. */
  across?: ReactNode
}
export function Spread({ book, at, leaf = 0, bar, tabs, left, right, across }: SpreadProps) {
  const sheet = useTurn(book, at + leaf / 100)
  const isOpen = !!across || (!!left && !!right)
  return (
    <div className={cx(styles['spread'], styles[book], !!tabs && styles['tabbed'], isOpen && styles['open'])}>
      <div className={styles['bar']}>
        <TrailBack />
        {bar}
      </div>
      <div className={styles['volume']}>
        <div className={styles['cover']} />
        {tabs}
        <div className={styles['leaves']}>
          {(left || across) && <div className={cx(styles['leaf'], styles['left'])}>{left}</div>}
          {(right || across) && <div className={cx(styles['leaf'], styles['right'])}>{right}</div>}
          {across && <div className={styles['across']}>{across}</div>}
          {isOpen && (
            <>
              <span className={cx(styles['number'], styles['even'])} aria-hidden="true">
                {at * 2 + 2}
              </span>
              <span className={cx(styles['number'], styles['odd'])} aria-hidden="true">
                {at * 2 + 3}
              </span>
              <div className={styles['turning']} aria-hidden="true">
                <div ref={sheet} />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
