// Страница учебника. Слева доска, справа шаги: открыт один, остальные видны названиями.
import { useI18n } from '@tropa/i18n'
import { Button, cx, Icon } from '@tropa/ui'
import { useMemo, useRef, useState } from 'react'
import { getSaved } from '../../../model/index.ts'
import book from '../Book.module.css'
import { DiagramBoard } from '../player/DiagramBoard.tsx'
import type { MovePlayer } from '../player/MovePlayer.ts'
import { PlayerBar } from '../player/PlayerBar.tsx'
import { type LessonItem, lessonItems } from './lesson-items.ts'
import { type LessonRefs, useFlat, useShownStep } from './lesson-view.ts'
import styles from './LessonPage.module.css'
import { LessonStep } from './LessonStep.tsx'
import { Lead, type ManualPageProps, Near, NextPage } from './ManualParts.tsx'
import parts from './ManualPage.module.css'
import { PageSpread } from './ManualSpread.tsx'
import { practiceOf } from './practice.ts'
import { useLesson } from './use-lesson.ts'

export function LessonPage({ manual, page }: ManualPageProps) {
  const i18n = useI18n()
  const { t } = i18n
  const [state] = useState(getSaved)
  const items = useMemo(() => lessonItems(page), [page])
  const { current, player, pick } = useLesson(page, items)
  const refs = useLessonRefs()
  useFlat(refs)
  useShownStep(current, refs)
  const tasks = practiceOf(page, state, i18n)
  return (
    <PageSpread manual={manual} page={page}>
      <article
        className={cx(
          book['scroll'],
          parts['root'],
          styles['root'],
          styles['page'],
          current === items.length - 1 && styles['done'],
        )}
        data-scroll
      >
        <div ref={refs.sheet} className={player ? styles['duo'] : styles['solo']}>
          <Lead page={page} className={styles['lead']} />
          {player && (
            <div ref={refs.side} className={styles['side']}>
              <Side player={player} items={items} shown={items[current]!} />
            </div>
          )}
          <ol className={styles['steps']}>
            {items.map((item, i) => (
              <LessonStep
                key={i}
                ref={i === current ? refs.row : undefined}
                item={item}
                tasks={tasks}
                state={i === current ? 'open' : i < current ? 'past' : undefined}
                onPick={() => pick(i)}
              />
            ))}
          </ol>
          <div className={cx(parts['end'], styles['end'])}>
            <Near manual={manual} page={page} className={styles['near']} />
            <div ref={refs.foot} className={cx(parts['foot'], styles['foot'])}>
              <Button
                variant="primary"
                className={cx(parts['main'], styles['main'], styles['onward'])}
                onClick={() => pick(current + 1)}
              >
                {t('Дальше')}
                <Icon name="stepForward" />
              </Button>
              <NextPage manual={manual} page={page} className={cx(styles['main'], styles['next'])} />
            </div>
          </div>
        </div>
      </article>
    </PageSpread>
  )
}

function useLessonRefs(): LessonRefs {
  const sheet = useRef<HTMLDivElement>(null)
  const side = useRef<HTMLDivElement>(null)
  const foot = useRef<HTMLDivElement>(null)
  const row = useRef<HTMLLIElement>(null)
  return useMemo(() => ({ sheet, side, foot, row }), [])
}

function Side({ player, items, shown }: { player: MovePlayer; items: LessonItem[]; shown: LessonItem }) {
  return (
    <>
      <DiagramBoard player={player} diagram={shown.diagram!} className={styles['board']} />
      {items.some(({ own }) => own?.moves.length) && <PlayerBar player={player} place="side" />}
    </>
  )
}
