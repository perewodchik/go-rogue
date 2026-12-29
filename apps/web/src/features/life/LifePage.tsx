// Сборник «Жизнь и смерть»: серии по двенадцать. Раскрыта та, где вы сейчас, остальные одной строкой.
import { MiniBoard } from '@tropa/board'
import type { LifeProblem } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { Banner, Button, Card, cx, Icon, Meter, Page } from '@tropa/ui'
import { type MouseEvent, useState } from 'react'
import { flushSync } from 'react-dom'
import { useSaved } from '../../model/index.ts'
import { open } from '../../nav/index.ts'
import { diagramOf } from './diagram.ts'
import styles from './LifePage.module.css'
import { toDrills } from './links.ts'
import { Mark, useMarkText } from './Mark.tsx'
import { SetProgress } from './SetProgress.tsx'
import {
  findLife,
  fixedIn,
  type LifeSet,
  markOf,
  nextLife,
  rangeOf,
  setOf,
  sets,
  slotsOf,
  solvedIn,
} from './sets.ts'

const start = (problem: LifeProblem) => open({ kind: 'life', problem: problem.n })

export function LifePage() {
  const { t } = useI18n()
  const state = useSaved()
  const next = nextLife(state)
  const [opened, setOpened] = useState(() => setOf(next?.n ?? 1)[0]!.n)
  return (
    <Page className={styles['life']}>
      <a className={styles['back']} {...toDrills()}>
        <Icon name="stepBack" />
        {t('Задачи')}
      </a>
      <Overview next={next} />
      <Card className={styles['sets']}>
        {sets.map((set) => (
          <Series
            key={set[0]!.n}
            set={set}
            isOpen={set[0]!.n === opened}
            onToggle={() => setOpened(set[0]!.n === opened ? 0 : set[0]!.n)}
          />
        ))}
        <p className={styles['source']}>
          {t(
            'Позиции: Чо Чикун, «Энциклопедия жизни и смерти», часть 1. Ответы посчитаны перебором и сверены с разборами на OGS.',
          )}
        </p>
      </Card>
    </Page>
  )
}

/** Сколько решено и одна кнопка: решать дальше. */
function Overview({ next }: { next: LifeProblem | null }) {
  const { t } = useI18n()
  const state = useSaved()
  const solved = solvedIn(state, sets.flat())
  const fixed = fixedIn(state, sets.flat())
  return (
    <Banner className={styles['top']}>
      <div>
        <h1>{t('Жизнь и смерть')}</h1>
        <p>
          {t(
            'Белые отвечают на любой ваш ход. Ошиблись: доиграйте и увидите, чем это кончится. После пяти ошибок появится подсказка.',
          )}
        </p>
        <SetProgress />
        <div className={styles['buttons']}>
          {next && (
            <Button variant="primary" onClick={() => start(next)}>
              {solved ? t('Продолжить с задачи {n}', { n: next.n }) : t('Начать с первой')}
            </Button>
          )}
          {fixed.length > 0 && (
            <Button variant={next ? 'secondary' : 'primary'} onClick={() => start(fixed[0]!)}>
              {t('Решить самому: {n}', { n: fixed.length })}
            </Button>
          )}
        </div>
      </div>
      {next && <MiniBoard position={diagramOf(next)} size={168} />}
    </Banner>
  )
}

interface SeriesProps {
  set: LifeSet
  isOpen: boolean
  onToggle(): void
}
function Series({ set, isOpen, onToggle }: SeriesProps) {
  const { t } = useI18n()
  const state = useSaved()
  const solved = solvedIn(state, set)
  const slots = slotsOf(set)
  const isDone = solved === set.length
  // Серия выше свернулась, и всё под ней поднялось: возвращаем нажатую строку на экран.
  const toggle = ({ currentTarget }: MouseEvent) => {
    flushSync(onToggle)
    currentTarget.scrollIntoView({ block: 'nearest' })
  }
  return (
    <section>
      <h2>
        <button type="button" aria-expanded={isOpen} onClick={toggle}>
          <b>{t('Задачи {a}–{b}', rangeOf(set))}</b>
          <Meter className={styles['meter']} done={solved} of={set.length} />
          <small>
            {isDone && <Mark mark={fixedIn(state, set).length ? 'fixed' : 'clean'} />}
            {isDone ? t('Решено') : t('{k} из {n}', { k: solved, n: set.length })}
          </small>
          <Icon name="down" />
        </button>
      </h2>
      {isOpen && (
        <ul className={cx(styles['tiles'], slots.length === 4 && styles['four'])}>
          {slots.map(({ n, problem }) =>
            problem ? <Tile key={n} problem={problem} /> : <Gap key={n} n={n} />,
          )}
        </ul>
      )}
    </section>
  )
}

/** Номер из книги, для которого задачи пока нет. */
function Gap({ n }: { n: number }) {
  const { t } = useI18n()
  return (
    <li className={styles['empty']}>
      <MiniBoard position={{ ...diagramOf(findLife(1)), black: [], white: [], window: [0, 0, 7, 7] }} />
      <span>{n}</span>
      <small>{t('Пока нет')}</small>
    </li>
  )
}

function Tile({ problem }: { problem: LifeProblem }) {
  const { t } = useI18n()
  const markText = useMarkText()
  const mark = markOf(useSaved(), problem)
  return (
    <li>
      <button
        type="button"
        className={cx(mark && styles['solved'])}
        aria-label={`${t('Задача {n}', { n: problem.n })}, ${markText(mark)}`}
        onClick={() => start(problem)}
      >
        <MiniBoard position={diagramOf(problem)} />
        <span>
          {problem.n}
          <Mark mark={mark} />
        </span>
        <small>{problem.goal === 'kill' ? t('Убить') : t('Спасти')}</small>
      </button>
    </li>
  )
}
