// Раскрытая книга, одна для записок и учебника: строка навигации, закладки, обложка и две равные страницы.
import { cx } from '@tropa/ui'
import type { ReactNode } from 'react'
import { TrailBack } from '../TrailBack.tsx'
import { Corner } from './Corner.tsx'
import { EdgeArrow } from './EdgeArrow.tsx'
import type { Turn } from './flip.ts'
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
  /** Свои номера страниц. false: номеров нет, как у оглавления. */
  numbers?: readonly [number, number] | false
  /** Куда ведут уголки и стрелки у краёв страниц. */
  turns?: Turns | undefined
  /** Невидимая мерка размером с разворот. */
  ruler?: ReactNode
}
export interface Turns {
  onward?: Turn | undefined
  back?: Turn | undefined
}
export function Spread(props: SpreadProps) {
  const { book, at, leaf = 0, bar, tabs, left, right, across, turns, ruler } = props
  const { numbers = [at * 2 + 2, at * 2 + 3] } = props
  const sheet = useTurn(book, at + leaf / 100)
  const isOpen = !!across || (!!left && !!right)
  return (
    <div className={cx(styles['spread'], styles[book], !!tabs && styles['tabbed'], isOpen && styles['open'])}>
      <div className={styles['bar']}>
        {bar}
        <TrailBack always />
      </div>
      <div className={styles['volume']}>
        <div className={styles['cover']} />
        {tabs}
        <div className={styles['leaves']} data-leaves>
          {(left || across) && (
            <div className={cx(styles['leaf'], styles['left'])} data-page>
              {left}
            </div>
          )}
          {(right || across) && (
            <div className={cx(styles['leaf'], styles['right'])} data-page>
              {right}
            </div>
          )}
          {across && (
            <div className={styles['across']} data-page>
              {across}
            </div>
          )}
          {isOpen && ruler && (
            <div className={styles['across']} data-ruler>
              {ruler}
            </div>
          )}
          {isOpen && (
            <>
              {numbers && (
                <>
                  <span className={cx(styles['number'], styles['even'])} data-number aria-hidden="true">
                    {numbers[0]}
                  </span>
                  <span className={cx(styles['number'], styles['odd'])} data-number aria-hidden="true">
                    {numbers[1]}
                  </span>
                </>
              )}
              <div ref={sheet} className={styles['turning']} aria-hidden="true" />
              {turns?.back && <Corner by={-1} turn={turns.back} />}
              {turns?.onward && <Corner by={1} turn={turns.onward} />}
              {turns?.back && <EdgeArrow by={-1} turn={turns.back} />}
              {turns?.onward && <EdgeArrow by={1} turn={turns.onward} />}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
