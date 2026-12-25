// Глава учебника. На развороте течёт по страницам, как в печатной книге, на узком экране идёт одной лентой.
import { useI18n } from '@tropa/i18n'
import { Button, cx, Icon } from '@tropa/ui'
import { useEffect, useRef, useState } from 'react'
import { getSaved, setBookmark } from '../../../model/index.ts'
import { flipFrom, type Turn } from '../spread/flip.ts'
import { Lead, type ManualPageProps, Near, NextPage } from './ManualParts.tsx'
import parts from './ManualPage.module.css'
import { PageSpread } from './ManualSpread.tsx'
import { practiceOf } from './practice.ts'
import { PracticeList } from './PracticeList.tsx'
import { blocksOf } from './reading.ts'
import { ReadingBlock } from './ReadingBlock.tsx'
import styles from './ReadingPage.module.css'
import { chapterTurn } from './chapter-turn.ts'
import { usePages } from './use-pages.ts'
import { useReadAtEnd } from './use-read-at-end.ts'
import { useReadingPlayers } from './use-reading-players.ts'

export function ReadingPage({ manual, page }: ManualPageProps) {
  const i18n = useI18n()
  const { t } = i18n
  const [state] = useState(getSaved)
  const [blocks] = useState(() => blocksOf(page))
  const { flow, leaf, count, leafAt, show } = usePages(page.id, i18n.lang)
  const end = useRef<HTMLDivElement>(null)
  const isLast = leaf === count - 1
  useEffect(() => setBookmark({ last: 'manual', page: page.id }), [page])
  useReadAtEnd(page, end, count > 0 && isLast)
  const turnOf = (by: 1 | -1): Turn => {
    const next = leaf + by
    if (next < 0 || next >= count) return chapterTurn(manual, page, by)
    return { go: () => show(next), peek: (copy) => showLeaf(copy, next) }
  }
  const turn = (by: 1 | -1) => flipFrom(flow.current!, by, turnOf(by))
  const { players, touch } = useReadingPlayers({
    blocks,
    isHere: count ? (block) => leafAt(block + 1) === leaf : undefined,
    leaf,
    onTurn: turn,
  })
  /** Клавиатура ушла к кнопке на другом развороте: открываем его. */
  const follow = (target: Element) => {
    const piece = [...flow.current!.children].findIndex((node) => node.contains(target))
    if (count && piece >= 0 && leafAt(piece) !== leaf) show(leafAt(piece))
  }
  return (
    <PageSpread
      manual={manual}
      page={page}
      leaf={leaf}
      turns={count ? { onward: turnOf(1), back: turnOf(-1) } : undefined}
    >
      <article className={cx(parts['root'], styles['root'], styles['article'])}>
        <div className={styles['window']} onFocus={(event) => follow(event.target)}>
          <div ref={flow} className={styles['flow']} data-flow style={{ translate: `${-100 * leaf}%` }}>
            <div className={styles['piece']}>
              <Lead page={page} className={styles['lead']} />
            </div>
            {blocks.map((block, i) => (
              <ReadingBlock key={i} block={block} player={players[i]!} onTouch={touch} />
            ))}
            <section className={cx(styles['piece'], styles['try'])}>
              <h2>{t('Попробовать')}</h2>
              <PracticeList tasks={practiceOf(page, state, i18n)} className={styles['practice']} />
            </section>
            <section className={cx(styles['piece'], styles['beside'])}>
              <Near manual={manual} page={page} className={styles['near']} />
              <div ref={end} />
            </section>
          </div>
        </div>
        <Foot manual={manual} page={page} leaf={leaf} isLast={isLast || !count} onTurn={turn} />
      </article>
    </PageSpread>
  )
}

interface FootProps extends ManualPageProps {
  leaf: number
  isLast: boolean
  onTurn(by: 1 | -1): void
}
function Foot({ manual, page, leaf, isLast, onTurn }: FootProps) {
  const { t } = useI18n()
  return (
    <div className={cx(parts['foot'], styles['foot'])}>
      {leaf > 0 && (
        <Button className={styles['back']} onClick={() => onTurn(-1)}>
          <Icon name="stepBack" />
          {t('Назад')}
        </Button>
      )}
      {isLast ? (
        <NextPage manual={manual} page={page} />
      ) : (
        <Button variant="primary" className={parts['main']} onClick={() => onTurn(1)}>
          {t('Дальше')}
          <Icon name="stepForward" />
        </Button>
      )}
    </div>
  )
}

/** Копия разворота для перелистывания: в ней открыт соседний. */
function showLeaf(copy: HTMLElement, leaf: number): void {
  copy.querySelector<HTMLElement>('[data-flow]')!.style.translate = `${-100 * leaf}%`
  copy.querySelectorAll('[data-number]').forEach((number, i) => (number.textContent = `${leaf * 2 + i + 1}`))
}
