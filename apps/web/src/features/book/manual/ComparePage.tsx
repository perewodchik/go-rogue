// Сравнение: один вопрос, две доски рядом, верно и неверно. На узком экране все вопросы подряд.
import type { ManualPair, ManualStep } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { Button, cx, Icon } from '@tropa/ui'
import { useEffect, useRef, useState } from 'react'
import { getSaved, setBookmark } from '../../../model/index.ts'
import book from '../Book.module.css'
import { useIsWide } from '../spread/use-is-wide.ts'
import styles from './ComparePage.module.css'
import { ComparePair } from './ComparePair.tsx'
import { Lead, type ManualPageProps, Near, NextPage } from './ManualParts.tsx'
import parts from './ManualPage.module.css'
import { PageSpread } from './ManualSpread.tsx'
import { practiceOf } from './practice.ts'
import { PracticeList } from './PracticeList.tsx'
import { useReadAtEnd } from './use-read-at-end.ts'

export function ComparePage({ manual, page }: ManualPageProps) {
  const i18n = useI18n()
  const { t } = i18n
  const isWide = useIsWide()
  const [state] = useState(getSaved)
  const [current, setCurrent] = useState(0)
  const pairs = page.pairs!
  const steps: ManualStep[] = [...page.steps, ...(page.mistake ? [page.mistake] : [])]
  const isTry = current === pairs.length
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => setBookmark({ last: 'manual', page: page.id }), [page])
  useReadAtEnd(page, end, current >= pairs.length - 1)
  const pick = (next: number) => setCurrent(Math.max(0, Math.min(pairs.length, next)))
  return (
    <PageSpread manual={manual} page={page}>
      <article className={cx(book['scroll'], parts['root'], styles['root'], styles['compare'])} data-scroll>
        <Lead page={page} className={styles['lead']} />
        {(isWide ? pairs.slice(current, current + 1) : pairs).map((pair) => (
          <ComparePair
            key={pair.title}
            pair={pair}
            steps={steps}
            isAlone={isWide}
            onEnd={(by) => pick(current + by)}
          />
        ))}
        {(isTry || !isWide) && (
          <section className={styles['try']}>
            <h2>{t('Попробовать')}</h2>
            <PracticeList tasks={practiceOf(page, state, i18n)} className={styles['practice']} />
            <Near manual={manual} page={page} className={styles['near']} />
            <div ref={end} />
          </section>
        )}
        <div className={cx(parts['foot'], styles['foot'])}>
          {isWide && <Questions pairs={pairs} current={current} onPick={pick} />}
          {isTry || !isWide ? (
            <NextPage manual={manual} page={page} />
          ) : (
            <Button variant="primary" className={parts['main']} onClick={() => pick(current + 1)}>
              {t('Дальше')}
              <Icon name="stepForward" />
            </Button>
          )}
        </div>
      </article>
    </PageSpread>
  )
}

interface QuestionsProps {
  pairs: ManualPair[]
  current: number
  onPick(next: number): void
}
/** Вопросы страницы одной строкой, последней стоит практика. */
function Questions({ pairs, current, onPick }: QuestionsProps) {
  const { t } = useI18n()
  return (
    <div className={styles['questions']}>
      {[...pairs.map(({ title }) => title), 'Попробовать'].map((title, i) => (
        <button
          key={title}
          type="button"
          aria-label={t(title)}
          title={t(title)}
          aria-pressed={i === current}
          onClick={() => onPick(i)}
        >
          <i>{i + 1}</i>
          <span>{t(title)}</span>
        </button>
      ))}
    </div>
  )
}
