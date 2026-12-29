// Сборник «Жизнь и смерть»: сто задач десятками. Раскрыта та, где вы сейчас, остальные одной строкой.
import { MiniBoard } from '@tropa/board'
import type { LifeProblem } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { Banner, Button, Card, cx, Icon, Meter, Page } from '@tropa/ui'
import { type MouseEvent, useState } from 'react'
import { flushSync } from 'react-dom'
import { useSaved } from '../../model/index.ts'
import { open } from '../../nav/index.ts'
import styles from './LifePage.module.css'
import { toDrills } from './links.ts'
import { diagramOf } from './solve.tsx'
import { useMarkText } from './TenRow.tsx'
import { findLife, fixedIn, lifeCount, markOf, nextLife, slotsOf, solvedIn, tenOf, tens } from './tens.ts'

const start = (problem: LifeProblem) => open({ kind: 'life', problem: problem.n })

export function LifePage() {
  const { t } = useI18n()
  const state = useSaved()
  const next = nextLife(state)
  const [opened, setOpened] = useState(() => tenOf(next?.n ?? 1)[0]!.n)
  return (
    <Page className={styles['life']}>
      <a className={styles['back']} {...toDrills()}>
        <Icon name="stepBack" />
        {t('Задачи')}
      </a>
      <Overview next={next} />
      <Card className={styles['tens']}>
        {tens.map((ten) => (
          <Ten
            key={ten[0]!.n}
            ten={ten}
            isOpen={ten[0]!.n === opened}
            onToggle={() => setOpened(ten[0]!.n === opened ? 0 : ten[0]!.n)}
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
  const all = tens.flat()
  const solved = solvedIn(state, all)
  const fixed = fixedIn(state, all)
  return (
    <Banner className={styles['top']}>
      <div>
        <h1>{t('Жизнь и смерть')}</h1>
        <p>{t('Белые отвечают на любой ваш ход. Ошиблись: доиграйте и увидите, чем это кончится.')}</p>
        <div className={styles['progress']}>
          <Meter done={solved} of={lifeCount} />
          <b>{t('Решено {k} из {n}', { k: solved, n: lifeCount })}</b>
        </div>
        <div className={styles['buttons']}>
          {next && (
            <Button variant="primary" onClick={() => start(next)}>
              {solved ? t('Продолжить с задачи {n}', { n: next.n }) : t('Начать с первой')}
            </Button>
          )}
          {fixed.length > 0 && (
            <Button variant={next ? 'secondary' : 'primary'} onClick={() => start(fixed[0]!)}>
              {t('Повторить трудные: {n}', { n: fixed.length })}
            </Button>
          )}
        </div>
      </div>
      {next && <MiniBoard position={diagramOf(next)} size={168} />}
    </Banner>
  )
}

interface TenProps {
  ten: readonly LifeProblem[]
  isOpen: boolean
  onToggle(): void
}
function Ten({ ten, isOpen, onToggle }: TenProps) {
  const { t } = useI18n()
  const state = useSaved()
  const solved = solvedIn(state, ten)
  // Десятка выше свернулась, и всё под ней поднялось: возвращаем нажатую строку на экран.
  const toggle = ({ currentTarget }: MouseEvent) => {
    flushSync(onToggle)
    currentTarget.scrollIntoView({ block: 'nearest' })
  }
  return (
    <section>
      <h2>
        <button type="button" aria-expanded={isOpen} onClick={toggle}>
          <b>{t('Задачи {a}–{b}', { a: ten[0]!.n, b: ten.at(-1)!.n })}</b>
          <span className={styles['stones']} aria-hidden="true">
            {slotsOf(ten).map(({ n, problem }) => (
              <i key={n} className={cx(problem ? styles[markOf(state, problem) ?? ''] : styles['gap'])} />
            ))}
          </span>
          <small>{solved === ten.length ? t('Решено') : t('{k} из {n}', { k: solved, n: ten.length })}</small>
          <Icon name="down" />
        </button>
      </h2>
      {isOpen && (
        <ul className={styles['tiles']}>
          {slotsOf(ten).map(({ n, problem }) =>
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
      <span>
        <i className={styles['gap']} />
        {n}
      </span>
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
        className={cx(mark && styles[mark])}
        aria-label={`${t('Задача {n}', { n: problem.n })}, ${markText(mark)}`}
        onClick={() => start(problem)}
      >
        <MiniBoard position={diagramOf(problem)} />
        <span>
          <i className={cx(styles[mark ?? ''])} />
          {problem.n}
        </span>
        <small>{problem.goal === 'kill' ? t('Убить') : t('Спасти')}</small>
      </button>
    </li>
  )
}
