// Черновик страницы сборника: карточки на столе, порядок и номера как в книге.
// Нерешённые светлые, решённые уходят в тон стола, о пропущенных номерах строка внизу.
// По полосе видно решённое, за неё же листают. Сам стол кладёт app.
import { MiniBoard } from '@tropa/board'
import { type LifeBookId, lifeBooks, type LifeProblem } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { Button, cx, Icon } from '@tropa/ui'
import { type CSSProperties, useState } from 'react'
import { useSaved } from '../../../model/index.ts'
import { solveLife } from '../decks.ts'
import { diagramOf } from '../diagram.ts'
import { toDrills } from '../links.ts'
import { isSolved, nextLife, sets, slotsOf, solvedIn } from '../sets.ts'
import { bookWords, goalText, missingText } from '../words.ts'
import styles from './LifeCardsDraft.module.css'

/** Три ряда по пять, на телефоне пять по три: страница видна почти целиком. */
const ON_PAGE = 15

interface CardPage {
  problems: readonly LifeProblem[]
  /** Номера, которых нет среди карточек этой страницы. */
  missing: number[]
}
function pagesOf(book: LifeBookId): CardPage[] {
  const all = lifeBooks[book]
  const empty = sets[book].flatMap(slotsOf).flatMap(({ n, problem }) => (problem ? [] : [n]))
  return Array.from({ length: Math.ceil(all.length / ON_PAGE) }, (_, i) => {
    const before = all[i * ON_PAGE - 1]?.n ?? 0
    const isLast = (i + 1) * ON_PAGE >= all.length
    const problems = all.slice(i * ON_PAGE, (i + 1) * ON_PAGE)
    const last = isLast ? Infinity : problems.at(-1)!.n
    return { problems, missing: empty.filter((n) => n > before && n < last) }
  })
}

export default function LifeCardsDraft({ book }: { book: LifeBookId }) {
  const { t } = useI18n()
  const state = useSaved()
  const all = lifeBooks[book]
  const done = solvedIn(state, all)
  const next = nextLife(state, book)
  const { heading, credits } = bookWords(book)
  return (
    <div className={styles['place']}>
      <header className={styles['head']}>
        <a {...toDrills()}>
          <Icon name="stepBack" />
          {t('Практика')}
        </a>
        <h1>{heading}</h1>
        <p>{t('Решено {k} из {n}', { k: done, n: all.length })}</p>
        {next && <Button onClick={() => solveLife(next)}>{done ? t('Продолжить') : t('Начать')}</Button>}
      </header>
      <Cards book={book} first={next?.n ?? 1} />
      <p className={styles['source']}>{credits}</p>
    </div>
  )
}

/** first: номер, на котором сборник открыт сначала. */
function Cards({ book, first }: { book: LifeBookId; first: number }) {
  const { t } = useI18n()
  const state = useSaved()
  const [pages] = useState(() => pagesOf(book))
  const [at, setAt] = useState(() => pages.findIndex(({ problems }) => problems.some(({ n }) => n === first)))
  const { problems, missing } = pages[at]!
  const range = `${problems[0]!.n}–${problems.at(-1)!.n}`
  const turn = (by: -1 | 1) => (
    <button
      type="button"
      className={styles['turn']}
      aria-label={by > 0 ? t('Следующая страница') : t('Предыдущая страница')}
      disabled={!pages[at + by]}
      onClick={() => setAt(at + by)}
    >
      <Icon name={by > 0 ? 'stepForward' : 'stepBack'} />
    </button>
  )
  return (
    <section className={styles['cards']}>
      <div className={styles['strip']}>
        {pages.map((own, i) => (
          <i
            key={i}
            className={cx(i === at && styles['here'])}
            style={
              { '--full': `${(solvedIn(state, own.problems) / own.problems.length) * 100}%` } as CSSProperties
            }
          />
        ))}
        <input
          type="range"
          min={0}
          max={pages.length - 1}
          value={at}
          aria-label={t('Страница')}
          aria-valuetext={range}
          onChange={({ target }) => setAt(Number(target.value))}
        />
      </div>
      <ol>
        {problems.map((problem) => (
          <li key={problem.n}>
            <Card problem={problem} isDone={isSolved(state, problem)} />
          </li>
        ))}
      </ol>
      <footer>
        {turn(-1)}
        <b>{range}</b>
        {turn(1)}
      </footer>
      {missing.length > 0 && <p className={styles['source']}>{missingText(missing)}</p>}
    </section>
  )
}

function Card({ problem, isDone }: { problem: LifeProblem; isDone: boolean }) {
  const { t } = useI18n()
  const { n } = problem
  const goal = goalText(problem)
  return (
    <button
      type="button"
      className={cx(styles['card'], isDone && styles['done'])}
      aria-label={`${t('Задача {n}', { n })}. ${goal}`}
      title={goal}
      onClick={() => solveLife(problem)}
    >
      <b>{n}</b>
      <MiniBoard position={diagramOf(problem)} size={130} />
      {isDone && (
        <i>
          <Icon name="tick" />
        </i>
      )}
    </button>
  )
}
