// Слова и доски главы подряд, кусок за куском. Где какой стоит, решает раскладка.
import type { ManualPage } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { cx } from '@tropa/ui'
import type { Ref } from 'react'
import type { Saved } from '../../../model/index.ts'
import type { MovePlayer } from '../player/MovePlayer.ts'
import { Lead } from './ManualParts.tsx'
import { practiceOf } from './practice.ts'
import { PracticeList } from './PracticeList.tsx'
import type { Block } from './reading.ts'
import { ReadingBlock } from './ReadingBlock.tsx'
import styles from './ReadingPage.module.css'

interface ChapterProps {
  page: ManualPage
  state: Saved
  blocks: Block[]
  players: (MovePlayer | null)[]
  onTouch?(player: MovePlayer): void
  end?: Ref<HTMLDivElement>
  /** Только место: доски не рисуются. */
  isSketch?: boolean
}
export function Chapter({ page, state, blocks, players, onTouch, end, isSketch }: ChapterProps) {
  const i18n = useI18n()
  return (
    <>
      <div className={styles['piece']}>
        <Lead page={page} className={styles['lead']} />
      </div>
      {blocks.map((block, i) => (
        <ReadingBlock key={i} block={block} player={players[i]!} onTouch={onTouch} isSketch={isSketch} />
      ))}
      <section className={cx(styles['piece'], styles['try'])}>
        <h2>{i18n.t('Попробовать')}</h2>
        <PracticeList tasks={practiceOf(page, state, i18n)} className={styles['practice']} />
        <div ref={end} />
      </section>
    </>
  )
}
