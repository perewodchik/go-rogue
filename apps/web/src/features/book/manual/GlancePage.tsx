// Памятка: все рисунки сразу, как таблица на одном развороте.
import type { Diagram, ManualPage, ManualStep } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { cx } from '@tropa/ui'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { getSaved, markRead, setBookmark } from '../../../model/index.ts'
import book from '../Book.module.css'
import { DiagramBoard } from '../player/DiagramBoard.tsx'
import { MovePlayer } from '../player/MovePlayer.ts'
import { PlayerBar } from '../player/PlayerBar.tsx'
import { useMoveKeys } from '../player/use-move-keys.ts'
import styles from './Glance.module.css'
import { Lead, type ManualPageProps, Near, NextPage } from './ManualParts.tsx'
import parts from './ManualPage.module.css'
import { practiceOf } from './practice.ts'
import { PracticeList } from './PracticeList.tsx'

export function GlancePage({ manual, page }: ManualPageProps) {
  const i18n = useI18n()
  const [state] = useState(getSaved)
  useEffect(() => {
    setBookmark({ last: 'manual', page: page.id })
    markRead(`manual/${page.id}`)
  }, [page])
  const tasks = practiceOf(page, state, i18n)
  return (
    <div className={cx(book['book'], parts['root'], styles['root'], styles['glance'])}>
      <div className={book['binding']}>
        <div className={cx(book['sheet'], styles['sheet'])}>
          <Lead manual={manual} page={page} />
          <Cards page={page} />
          <footer>
            {tasks.length > 0 && <PracticeList tasks={tasks} className={styles['practice']} />}
            <Near manual={manual} page={page} className={styles['near']} />
            <div className={cx(parts['foot'], styles['foot'])}>
              <NextPage manual={manual} page={page} className={styles['main']} />
            </div>
          </footer>
        </div>
      </div>
    </div>
  )
}

function Cards({ page: { steps, mistake } }: { page: ManualPage }) {
  const { t } = useI18n()
  const items = [...steps, ...(mistake ? [mistake] : [])]
  /** Рисунок, который трогали последним: его ходы листают стрелки. Второй в это время стоит. */
  const active = useRef<MovePlayer | null>(null)
  useMoveKeys(() => active.current)
  const touch = (player: MovePlayer) => {
    if (active.current !== player) active.current?.stop()
    active.current = player
  }
  const isListed = items.some(({ diagram }) => !diagram)
  const labelOf = (step: ManualStep, i: number): ReactNode =>
    step === mistake ? <em>{t('Частая ошибка')}</em> : isListed && <i>{i + 1}</i>
  return (
    <ol className={cx(styles['cards'], styles[`n${items.length}`], arePairs(items) && styles['pairs'])}>
      {items.map((step, i) =>
        step.diagram ? (
          <DiagramCard key={i} step={step} diagram={step.diagram} label={labelOf(step, i)} onTouch={touch} />
        ) : (
          <li key={i} className={styles['bare']}>
            <div>
              {labelOf(step, i)}
              {step.text && <p>{t(step.text)}</p>}
            </div>
          </li>
        ),
      )}
    </ol>
  )
}

/** Каждая вторая карточка показывает, как не надо: пары стоят одна под другой. */
const arePairs = (items: ManualStep[]): boolean =>
  items.length % 2 === 0 &&
  items.every(({ diagram }, i) => diagram && (i % 2 === 0 || /Не так/.test(diagram.text)))

interface DiagramCardProps {
  step: ManualStep
  diagram: Diagram
  label: ReactNode
  onTouch(player: MovePlayer): void
}
function DiagramCard({ step, diagram, label, onTouch }: DiagramCardProps) {
  const { t } = useI18n()
  const [player] = useState(() => new MovePlayer(diagram))
  useEffect(() => () => player.stop(), [player])
  return (
    <li onPointerDown={() => onTouch(player)}>
      <DiagramBoard player={player} diagram={diagram} className={styles['board']} onClick={player.toggle} />
      <div>
        {label}
        <b>{t(diagram.text)}</b>
        {step.text && <p>{t(step.text)}</p>}
        <PlayerBar player={player} place="tiny" />
      </div>
    </li>
  )
}
