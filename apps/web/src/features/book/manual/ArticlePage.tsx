// Статья: длинный текст с маленькими рисунками. На развороте он течёт по страницам, как в печатной книге,
// и листается; на узком экране идёт одной лентой.
import type { Diagram, ManualPage, ManualStep } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { Button, cx, Icon } from '@tropa/ui'
import { useEffect, useRef, useState } from 'react'
import { getSaved, setBookmark } from '../../../model/index.ts'
import { DiagramBoard } from '../player/DiagramBoard.tsx'
import { MovePlayer } from '../player/MovePlayer.ts'
import { PlayerBar } from '../player/PlayerBar.tsx'
import { useMoveKeys } from '../player/use-move-keys.ts'
import styles from './ArticlePage.module.css'
import { Lead, type ManualPageProps, Near, NextPage } from './ManualParts.tsx'
import parts from './ManualPage.module.css'
import { PageSpread } from './ManualSpread.tsx'
import { practiceOf } from './practice.ts'
import { PracticeList } from './PracticeList.tsx'
import { useLeaves } from './use-leaves.ts'
import { useReadAtEnd } from './use-read-at-end.ts'

export function ArticlePage({ manual, page }: ManualPageProps) {
  const i18n = useI18n()
  const { t } = i18n
  const [state] = useState(getSaved)
  const { flow, end, leaf, count, turn, follow } = useLeaves()
  const isLast = leaf === count - 1
  useEffect(() => setBookmark({ last: 'manual', page: page.id }), [page])
  useReadAtEnd(page, end, count > 0 && isLast)
  /** Рисунок, который трогали последним: его ходы листают стрелки, а без него страницы. */
  const active = useRef<MovePlayer | null>(null)
  useMoveKeys(
    () => active.current,
    (by) => {
      active.current = null
      turn(by)
    },
  )
  const touch = (player: MovePlayer) => {
    if (active.current !== player) active.current?.stop()
    active.current = player
  }
  return (
    <PageSpread manual={manual} page={page} leaf={leaf}>
      <article className={cx(parts['root'], styles['root'], styles['article'])}>
        <div className={styles['window']} onFocus={(event) => follow(event.target)}>
          <div ref={flow} className={styles['flow']} style={{ translate: `${-100 * leaf}%` }}>
            <Lead page={page} className={styles['lead']} />
            <Sections page={page} onTouch={touch} />
            <section className={styles['try']}>
              <h2>{t('Попробовать')}</h2>
              <PracticeList tasks={practiceOf(page, state, i18n)} className={styles['practice']} />
              <Near manual={manual} page={page} className={styles['near']} />
              <div ref={end} className={styles['end']} />
            </section>
          </div>
        </div>
        <div className={cx(parts['foot'], styles['foot'])}>
          {count > 1 && (
            <>
              <span className={styles['place']}>{t('{k} из {n}', { k: leaf + 1, n: count })}</span>
              {leaf > 0 && (
                <Button onClick={() => turn(-1)}>
                  <Icon name="stepBack" />
                  {t('Назад')}
                </Button>
              )}
            </>
          )}
          {isLast || !count ? (
            <NextPage manual={manual} page={page} />
          ) : (
            <Button variant="primary" className={parts['main']} onClick={() => turn(1)}>
              {t('Дальше')}
              <Icon name="stepForward" />
            </Button>
          )}
        </div>
      </article>
    </PageSpread>
  )
}

type OnTouch = (player: MovePlayer) => void
function Sections({ page: { steps, mistake }, onTouch }: { page: ManualPage; onTouch: OnTouch }) {
  return [...steps, ...(mistake ? [mistake] : [])].map((step, i) => (
    <Section key={i} step={step} isMistake={step === mistake} onTouch={onTouch} />
  ))
}

interface SectionProps {
  step: ManualStep
  isMistake: boolean
  onTouch: OnTouch
}
function Section({ step, isMistake, onTouch }: SectionProps) {
  const { t } = useI18n()
  return (
    <section className={cx(isMistake && styles['mistake'])}>
      {blocksOf(step).map((block, i) => (
        <div key={i} className={styles['block']}>
          {i === 0 && <h2>{isMistake ? t('Частая ошибка') : t(step.title!)}</h2>}
          {block.diagram && <Figure diagram={block.diagram} onTouch={onTouch} />}
          {block.words.map((text) => (
            <p key={text}>{t(text)}</p>
          ))}
        </div>
      ))}
    </section>
  )
}

interface Block {
  diagram?: Diagram
  words: string[]
}
/** Рисунок и слова о нём не разрывает ни страница, ни сгиб. Абзац перед рисунком всегда про него. */
function blocksOf({ text, diagram, more = [] }: ManualStep): Block[] {
  const blocks: Block[] = [{ ...(diagram && { diagram }), words: [text] }]
  for (const part of more) {
    const last = blocks.at(-1)!
    if (typeof part === 'string') last.words.push(part)
    else blocks.push({ diagram: part, words: last.words.splice(-1) })
  }
  return blocks
}

function Figure({ diagram, onTouch }: { diagram: Diagram; onTouch: OnTouch }) {
  const { t } = useI18n()
  const [player] = useState(() => new MovePlayer(diagram))
  useEffect(() => () => player.stop(), [player])
  const hasMoves = diagram.moves.length > 0
  return (
    <figure onPointerDown={() => hasMoves && onTouch(player)}>
      <DiagramBoard
        player={player}
        diagram={diagram}
        className={cx(styles['board'], hasMoves && styles['live'])}
        {...(hasMoves && { onClick: player.toggle })}
      />
      <figcaption>
        <PlayerBar player={player} place="tiny" />
        <b>{t(diagram.text)}</b>
      </figcaption>
    </figure>
  )
}
