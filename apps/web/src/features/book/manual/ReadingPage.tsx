// Глава учебника. На развороте течёт по страницам, как в печатной книге, на узком экране идёт одной лентой.
import { useI18n } from '@tropa/i18n'
import { cx } from '@tropa/ui'
import { useEffect, useRef, useState } from 'react'
import { getSaved, setBookmark } from '../../../model/index.ts'
import { flipFrom, type Turn } from '../spread/flip.ts'
import { useIsWide } from '../spread/use-is-wide.ts'
import { Chapter } from './Chapter.tsx'
import { type ManualPageProps, NextPage } from './ManualParts.tsx'
import parts from './ManualPage.module.css'
import { PageSpread } from './ManualSpread.tsx'
import { blocksOf } from './reading.ts'
import styles from './ReadingPage.module.css'
import { chapterTurn, nextOf } from './chapter-turn.ts'
import { firstNumber } from './numbers.ts'
import { partOf } from './parts.ts'
import { useLeaves } from './use-leaves.tsx'
import { usePages } from './use-pages.ts'
import { useReadAtEnd } from './use-read-at-end.ts'
import { useReadingPlayers } from './use-reading-players.ts'

export function ReadingPage({ manual, page }: ManualPageProps) {
  const { t, lang } = useI18n()
  const isWide = useIsWide()
  const [state] = useState(getSaved)
  const [blocks] = useState(() => blocksOf(page))
  const { flow, leaf, count, leafAt, show } = usePages(page.id, lang)
  const { leaves, ruler } = useLeaves(manual, state, isWide)
  const first = leaves && firstNumber(manual, leaves, partOf(manual, page), page)
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => setBookmark({ last: 'manual', page: page.id }), [page])
  useReadAtEnd(page, end, count > 0 && leaf === count - 1)
  const turnOf = (by: 1 | -1): Turn => {
    const next = leaf + by
    if (next >= 0 && next < count)
      return { go: () => show(next), peek: (copy) => showLeaf(copy, next, first) }
    const turn = chapterTurn(manual, page, by)
    if (by < 0) return turn
    const chapter = nextOf(manual, page)
    return {
      ...turn,
      name: chapter ? `${t('Следующая страница')}: ${t(chapter.title)}` : t('К оглавлению'),
    }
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
      first={first}
      ruler={ruler}
      turns={count ? { onward: turnOf(1), back: turnOf(-1) } : undefined}
    >
      <article className={cx(parts['root'], styles['root'], styles['article'])}>
        <div className={styles['window']} onFocus={(event) => follow(event.target)}>
          <div ref={flow} className={styles['flow']} data-flow style={{ translate: `${-100 * leaf}%` }}>
            <Chapter {...{ page, state, blocks, players, end }} onTouch={touch} />
          </div>
        </div>
        {!isWide && (
          <div className={parts['foot']}>
            <NextPage manual={manual} page={page} />
          </div>
        )}
      </article>
    </PageSpread>
  )
}

/** Копия разворота для перелистывания: в ней открыт соседний. */
function showLeaf(copy: HTMLElement, leaf: number, first: number | null): void {
  copy.querySelector<HTMLElement>('[data-flow]')!.style.translate = `${-100 * leaf}%`
  if (!first) return
  copy
    .querySelectorAll('[data-number]')
    .forEach((number, i) => (number.textContent = `${first + leaf * 2 + i}`))
}
