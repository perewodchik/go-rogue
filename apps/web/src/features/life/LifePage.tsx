// Страница сборника: один лист на столе. Слева название, кнопки и части по сто задач,
// справа открытая часть: четыре секции и двадцать пять карточек, пять на пять. Стол кладёт app.
import { MiniBoard } from '@tropa/board'
import { type LifeBookId, lifeBooks, type LifeProblem } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { Button, cx, Icon } from '@tropa/ui'
import { type CSSProperties, type ReactNode, useState } from 'react'
import { useSaved } from '../../model/index.ts'
import { solveLife } from './decks.ts'
import { cardOf } from './diagram.ts'
import { toDrills } from './links.ts'
import { lastSeen, type Part, partOf, parts, type Section, sectionOf, see } from './parts.ts'
import { isSolved, nextLife, placeIn, shareOf, solvedIn } from './sets.ts'
import { bookWords, gapText, goalText } from './words.ts'
import styles from './LifePage.module.css'

const fill = (share: number) => ({ '--full': `${share * 100}%` }) as CSSProperties

export function LifePage({ book }: { book: LifeBookId }) {
  const state = useSaved()
  // Открыта секция, из которой ушли за стол, а в первый раз та, где продолжать.
  const [at, setAt] = useState(() => lastSeen(book) ?? placeIn(state, book).next?.n ?? 1)
  const show = (n: number) => {
    see(book, n)
    setAt(n)
  }
  return (
    <div className={styles['sheet']}>
      <Head book={book} />
      <Parts book={book} at={at} onOpen={show} />
      <Sections part={partOf(book, at)} at={sectionOf(book, at)} onOpen={show} />
      <Cards section={sectionOf(book, at)} />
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
  const { heading, author, credits } = bookWords(book)
  return (
    <header className={styles['head']}>
      <a {...toDrills()}>
        <Icon name="stepBack" />
        {t('Практика')}
      </a>
      <h1>{heading}</h1>
      <Hint className={styles['author']} label={`${author}. ${credits}`} text={credits}>
        {author}
      </Hint>
      <p>{t('Решено {k} из {n}', { k: done, n: all.length })}</p>
      <div>
        {next && (
          <Button variant="primary" onClick={() => solveLife(next)}>
            {done ? t('Продолжить') : t('Начать')}
          </Button>
        )}
        {skipped.length > 0 && (
          <Button onClick={() => solveLife(skipped[0]!)}>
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
          <i style={fill(shareOf(state, part.problems))} />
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

/** Номер. Позиция видна, только когда на него навели мышь: двадцать пять досок сразу рябят в глазах. */
function Card({ problem, look }: { problem: LifeProblem; look: 'done' | 'next' | 'skipped' | '' }) {
  const { t } = useI18n()
  const [isShown, setShown] = useState(false)
  const { n } = problem
  const goal = goalText(problem)
  const state = look === 'done' ? t('Решена') : look === 'skipped' ? t('Пропущена') : ''
  return (
    <button
      type="button"
      className={cx(styles['card'], look && styles[look])}
      aria-label={[t('Задача {n}', { n }), goal, state].filter(Boolean).join('. ')}
      onPointerEnter={({ pointerType }) => pointerType === 'mouse' && setShown(true)}
      onPointerLeave={() => setShown(false)}
      onClick={() => solveLife(problem)}
    >
      <b>{n}</b>
      {look === 'done' && <Icon name="tick" />}
      {isShown && (
        <span data-preview>
          <MiniBoard position={cardOf(problem)} size={120} />
        </span>
      )}
    </button>
  )
}

/** Номер без задачи. */
function Gap({ n }: { n: number }) {
  const { t } = useI18n()
  const text = gapText(n)
  return (
    <Hint className={styles['gap']} label={`${t('Задача {n}', { n })}. ${text}`} text={text}>
      <b>{n}</b>
    </Hint>
  )
}

interface HintProps {
  className: string | undefined
  /** Для диктора: надпись вместе с пояснением. */
  label: string
  text: string
  children: ReactNode
}
/** Пояснение к надписи: мышью достаточно навести, на телефоне нажать. */
function Hint({ className, label, text, children }: HintProps) {
  const [isShown, setIsShown] = useState(false)
  return (
    <button
      type="button"
      className={cx(styles['hint'], className)}
      aria-label={label}
      onPointerEnter={({ pointerType }) => pointerType === 'mouse' && setIsShown(true)}
      onPointerLeave={({ pointerType }) => pointerType === 'mouse' && setIsShown(false)}
      onBlur={() => setIsShown(false)}
      onClick={() => setIsShown(true)}
    >
      {children}
      {isShown && <span>{text}</span>}
    </button>
  )
}
