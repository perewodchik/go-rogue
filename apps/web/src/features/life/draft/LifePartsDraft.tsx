// Черновик страницы сборника: один лист на столе. Слева название, кнопки и части по сто задач,
// справа открытая часть: четыре секции и двадцать пять карточек, пять на пять. Стол кладёт app.
import { MiniBoard } from '@tropa/board'
import { type LifeBookId, lifeBooks, type LifeProblem } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { Button, cx, Icon } from '@tropa/ui'
import { type CSSProperties, useState } from 'react'
import { type Saved, useSaved } from '../../../model/index.ts'
import { COLORS, solveLife } from '../decks.ts'
import { cardOf } from '../diagram.ts'
import { toDrills } from '../links.ts'
import { lastSeen, type Part, partOf, parts, type Section, sectionOf, see } from '../parts.ts'
import { isSolved, nextLife, placeIn, solvedIn } from '../sets.ts'
import { bookWords, gapText, goalText } from '../words.ts'
import styles from './LifePartsDraft.module.css'

const shareOf = (state: Saved, problems: readonly LifeProblem[]) =>
  problems.length ? solvedIn(state, problems) / problems.length : 0
const fill = (share: number) => ({ '--full': `${share * 100}%` }) as CSSProperties

export default function LifePartsDraft({ book }: { book: LifeBookId }) {
  const state = useSaved()
  // Открыта секция, из которой ушли за стол, а в первый раз та, где продолжать.
  const [at, setAt] = useState(() => lastSeen(book) ?? placeIn(state, book).next?.n ?? 1)
  const show = (n: number) => {
    see(book, n)
    setAt(n)
  }
  return (
    <div className={styles['sheet']} style={{ '--book': COLORS[book] } as CSSProperties}>
      <Head book={book} />
      <Parts book={book} at={at} onOpen={show} />
      <Sections part={partOf(book, at)} at={sectionOf(book, at)} onOpen={show} />
      <Cards section={sectionOf(book, at)} />
      <p className={styles['source']}>{bookWords(book).credits}</p>
    </div>
  )
}

/** Название и два входа: к первой новой задаче и к пропущенным. */
function Head({ book }: { book: LifeBookId }) {
  const { t } = useI18n()
  const state = useSaved()
  const all = lifeBooks[book]
  const { next, skipped } = placeIn(state, book)
  const done = solvedIn(state, all)
  return (
    <header className={styles['head']}>
      <a {...toDrills()}>
        <Icon name="stepBack" />
        {t('Практика')}
      </a>
      <h1>{bookWords(book).heading}</h1>
      <p>{t('Решено {k} из {n}', { k: done, n: all.length })}</p>
      <div>
        {next && (
          <Button variant="primary" onClick={() => solveLife(next)}>
            {done ? t('Продолжить') : t('Начать')}
          </Button>
        )}
        {skipped.length > 0 && (
          <Button className={styles['skips']} onClick={() => solveLife(skipped[0]!)}>
            {t('Пропущенные: {n}', { n: skipped.length })}
          </Button>
        )}
      </div>
    </header>
  )
}

interface PartsProps {
  book: LifeBookId
  /** Номер из открытой секции. */
  at: number
  onOpen(n: number): void
}
function Parts({ book, at, onOpen }: PartsProps) {
  const { t } = useI18n()
  const state = useSaved()
  // В части сразу открыта секция, где ещё есть что решать.
  const enter = ({ sections, problems }: Part) => {
    const first = sections[0]!.a
    const left = nextLife(state, book, first - 1)
    onOpen(left && problems.includes(left) ? left.n : first)
  }
  return (
    <nav className={styles['parts']} aria-label={t('Части')}>
      <h2>{t('Части')}</h2>
      {parts[book].map((part) => (
        <button
          key={part.no}
          type="button"
          className={cx(shareOf(state, part.problems) === 1 && styles['whole'])}
          aria-label={t('Часть {n}', { n: part.no })}
          aria-current={part === partOf(book, at) || undefined}
          onClick={() => enter(part)}
        >
          <b>{part.no}</b>
          <span>
            {part.sections.map((section) => (
              <i key={section.a} style={fill(shareOf(state, section.problems))} />
            ))}
          </span>
        </button>
      ))}
    </nav>
  )
}

interface SectionsProps {
  part: Part
  at: Section
  onOpen(n: number): void
}
function Sections({ part, at, onOpen }: SectionsProps) {
  const { t } = useI18n()
  const state = useSaved()
  return (
    <nav className={styles['sections']} aria-label={t('Секции')}>
      {part.sections.map((section) => {
        const { a, b, problems } = section
        const done = solvedIn(state, problems)
        return (
          <button
            key={a}
            type="button"
            aria-label={t('Задачи {a}–{b}', { a, b })}
            aria-current={section === at || undefined}
            onClick={() => onOpen(a)}
          >
            <b>
              {a}–{b}
            </b>
            <span>{done === problems.length ? <Icon name="tick" /> : `${done}/${problems.length}`}</span>
            <i style={fill(shareOf(state, problems))} />
          </button>
        )
      })}
    </nav>
  )
}

function Cards({ section }: { section: Section }) {
  const state = useSaved()
  const { book } = section.problems[0]!
  const { next, skipped } = placeIn(state, book)
  const lookOf = (problem: LifeProblem) =>
    isSolved(state, problem) ? 'done' : problem === next ? 'next' : skipped.includes(problem) ? 'skipped' : ''
  return (
    <ol className={styles['cards']}>
      {section.slots.map(({ n, problem }) => (
        <li key={n}>{problem ? <Card problem={problem} look={lookOf(problem)} /> : <Gap n={n} />}</li>
      ))}
    </ol>
  )
}

function Card({ problem, look }: { problem: LifeProblem; look: 'done' | 'next' | 'skipped' | '' }) {
  const { t } = useI18n()
  const { n } = problem
  const goal = goalText(problem)
  const state = look === 'done' ? t('Решена') : look === 'skipped' ? t('Пропущена') : ''
  return (
    <button
      type="button"
      className={cx(styles['card'], look && styles[look])}
      aria-label={[t('Задача {n}', { n }), goal, state].filter(Boolean).join('. ')}
      title={goal}
      onClick={() => solveLife(problem)}
    >
      <b>
        {n}
        {look === 'done' && <Icon name="tick" />}
      </b>
      <MiniBoard position={cardOf(problem)} size={120} />
    </button>
  )
}

/** Номер без задачи. Почему её нет: мышью достаточно навести, на телефоне нажать. */
function Gap({ n }: { n: number }) {
  const { t } = useI18n()
  const [isShown, setIsShown] = useState(false)
  return (
    <button
      type="button"
      className={styles['gap']}
      aria-label={`${t('Задача {n}', { n })}. ${gapText(n)}`}
      onPointerEnter={({ pointerType }) => pointerType === 'mouse' && setIsShown(true)}
      onPointerLeave={({ pointerType }) => pointerType === 'mouse' && setIsShown(false)}
      onBlur={() => setIsShown(false)}
      onClick={() => setIsShown(true)}
    >
      <b>{n}</b>
      {isShown && <span>{gapText(n)}</span>}
    </button>
  )
}
