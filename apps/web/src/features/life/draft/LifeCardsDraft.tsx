// Черновик страницы сборника: стопка с «Практики» разложена на столе. Крупная карточка это следующая
// задача, рядом остальные нерешённые, решённые убраны в свою стопку. Сам стол кладёт app.
import { MiniBoard } from '@tropa/board'
import { type LifeBookId, lifeBooks, type LifeProblem } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { Button, cx, Icon } from '@tropa/ui'
import { type CSSProperties, useState } from 'react'
import { useSaved } from '../../../model/index.ts'
import { open } from '../../../nav/index.ts'
import { DECK_COLORS, partsOf } from '../decks.ts'
import { diagramOf } from '../diagram.ts'
import { toDrills } from '../links.ts'
import { isSolved, nextLife, solvedIn } from '../sets.ts'
import { bookWords, goalText } from '../words.ts'
import styles from './LifeCardsDraft.module.css'

/** Крупная занимает четыре места, вместе с ней выходит четыре ровных ряда по пять. */
const ON_TABLE = 17
const solve = ({ book, n }: LifeProblem) => open({ kind: 'life', book, problem: n })

export default function LifeCardsDraft({ book }: { book: LifeBookId }) {
  const { t } = useI18n()
  const state = useSaved()
  const parts = partsOf(book)
  const next = nextLife(state, book)
  // Разложена часть, где остановились.
  const [at, setAt] = useState(() =>
    Math.max(
      0,
      parts.findIndex(({ problems }) => problems.includes(next!)),
    ),
  )
  const { heading, credits } = bookWords(book)
  return (
    <div className={styles['place']} style={{ '--deck': DECK_COLORS[book] } as CSSProperties}>
      <header className={styles['head']}>
        <a {...toDrills()}>
          <Icon name="stepBack" />
          {t('Практика')}
        </a>
        <h1>{heading}</h1>
        <p>{t('Решено {k} из {n}', { k: solvedIn(state, lifeBooks[book]), n: lifeBooks[book].length })}</p>
      </header>
      <div className={styles['parts']}>
        {parts.map(({ problems, a, b }, i) => (
          <button
            key={a}
            type="button"
            aria-label={t('Задачи {a}–{b}', { a, b })}
            aria-current={i === at || undefined}
            style={{ '--full': `${(solvedIn(state, problems) / problems.length) * 100}%` } as CSSProperties}
            onClick={() => setAt(i)}
          >
            {a}–{b}
          </button>
        ))}
      </div>
      <Cards key={at} {...parts[at]!} />
      <p className={styles['source']}>{credits}</p>
    </div>
  )
}

/** Одна часть на столе. */
function Cards({ problems, a, b }: ReturnType<typeof partsOf>[number]) {
  const { t } = useI18n()
  const state = useSaved()
  const [shown, setShown] = useState(ON_TABLE)
  const left = problems.filter((problem) => !isSolved(state, problem))
  const solved = problems.filter((problem) => isSolved(state, problem))
  return (
    <>
      {left.length > 0 && (
        <ol className={styles['cards']}>
          {left.slice(0, shown).map((problem, i) => (
            <Card
              key={problem.n}
              problem={problem}
              call={i ? undefined : solved.length ? t('Продолжить') : t('Начать')}
            />
          ))}
        </ol>
      )}
      {left.length > shown && (
        <Button className={styles['more']} onClick={() => setShown(shown + 20)}>
          {t('Показать ещё')}
        </Button>
      )}
      {solved.length > 0 && (
        <details className={styles['solved']} open={!left.length}>
          <summary>
            <i>
              <Icon name="tick" />
            </i>
            {t('Решённые задачи: {n}', { n: solved.length })}
          </summary>
          <ol className={styles['cards']}>
            {solved.map((problem) => (
              <Card key={problem.n} problem={problem} />
            ))}
          </ol>
        </details>
      )}
      {problems.length < b - a + 1 && (
        <p className={styles['source']}>
          {t('Остальные номера пропущены: ответ пока не проверен или решения нет.')}
        </p>
      )}
    </>
  )
}

/** call: надпись на крупной карточке, она же главная кнопка страницы. */
function Card({ problem, call }: { problem: LifeProblem; call?: string | undefined }) {
  const { t } = useI18n()
  const { n } = problem
  const isBig = !!call
  const goal = goalText(problem)
  return (
    <li className={cx(isBig && styles['big'])}>
      <button
        type="button"
        className={styles['card']}
        aria-label={`${t('Задача {n}', { n })}. ${goal}`}
        title={goal}
        onClick={() => solve(problem)}
      >
        <span>
          <b>{n}</b>
          {isBig && (
            <em>
              {call}
              <Icon name="forward" />
            </em>
          )}
        </span>
        <MiniBoard position={diagramOf(problem)} size={isBig ? 320 : 150} />
      </button>
    </li>
  )
}
