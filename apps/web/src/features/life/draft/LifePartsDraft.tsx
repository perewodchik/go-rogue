// Черновик страницы сборника. Слева части по сто задач, у каждой видно её четыре секции.
// Справа одна секция: двадцать пять карточек, квадрат пять на пять. Сам стол кладёт app.
import { MiniBoard } from '@tropa/board'
import { type LifeBookId, lifeBooks, type LifeProblem } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { Button, cx, Icon } from '@tropa/ui'
import { type CSSProperties, useState } from 'react'
import { type Saved, useSaved } from '../../../model/index.ts'
import { solveLife } from '../decks.ts'
import { diagramOf } from '../diagram.ts'
import { toDrills } from '../links.ts'
import { lastSeen, type Part, partOf, parts, type Section, sectionOf, see } from '../parts.ts'
import { isSolved, nextLife, placeIn, solvedIn } from '../sets.ts'
import { bookWords, gapText, goalText } from '../words.ts'
import styles from './LifePartsDraft.module.css'

const shareOf = (state: Saved, problems: readonly LifeProblem[]) =>
  problems.length ? solvedIn(state, problems) / problems.length : 0
const fill = (share: number) => ({ '--full': `${share * 100}%` }) as CSSProperties

export default function LifePartsDraft({ book }: { book: LifeBookId }) {
  const { t } = useI18n()
  const state = useSaved()
  // Открыта секция, из которой ушли за стол, а в первый раз та, где продолжать.
  const [at, setAt] = useState(() => lastSeen(book) ?? placeIn(state, book).next?.n ?? 1)
  const show = (n: number) => {
    see(book, n)
    setAt(n)
  }
  const part = partOf(book, at)
  const section = sectionOf(book, at)
  return (
    <div className={styles['place']}>
      <Head book={book} />
      <div className={styles['body']}>
        <nav className={styles['parts']} aria-label={t('Части')}>
          {parts[book].map((own) => (
            <PartTab
              key={own.no}
              part={own}
              isHere={own === part}
              onOpen={() => {
                // В части сразу открыта секция, где ещё есть что решать.
                const left = nextLife(state, book, own.sections[0]!.a - 1)
                show(left && own.problems.includes(left) ? left.n : own.sections[0]!.a)
              }}
            />
          ))}
        </nav>
        <div className={styles['part']}>
          <nav className={styles['sections']} aria-label={t('Секции')}>
            {part.sections.map((own) => (
              <SectionTab key={own.a} section={own} isHere={own === section} onOpen={() => show(own.a)} />
            ))}
          </nav>
          <ol key={section.a} className={styles['cards']}>
            {section.slots.map(({ n, problem }) => (
              <li key={n}>
                {problem ? <Card problem={problem} isDone={isSolved(state, problem)} /> : <Gap n={n} />}
              </li>
            ))}
          </ol>
        </div>
      </div>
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
  const { heading } = bookWords(book)
  return (
    <header className={styles['head']}>
      <a {...toDrills()}>
        <Icon name="stepBack" />
        {t('Практика')}
      </a>
      <h1>{heading}</h1>
      <p>{t('Решено {k} из {n}', { k: done, n: all.length })}</p>
      {skipped.length > 0 && (
        <Button onClick={() => solveLife(skipped[0]!)}>{t('Пропущенные: {n}', { n: skipped.length })}</Button>
      )}
      {next && (
        <Button variant="primary" onClick={() => solveLife(next)}>
          {done ? t('Продолжить') : t('Начать')}
        </Button>
      )}
    </header>
  )
}

interface PartTabProps {
  part: Part
  isHere: boolean
  onOpen(): void
}
function PartTab({ part: { no, problems, sections }, isHere, onOpen }: PartTabProps) {
  const { t } = useI18n()
  const state = useSaved()
  return (
    <button
      type="button"
      aria-label={t('Часть {n}', { n: no })}
      aria-current={isHere || undefined}
      onClick={onOpen}
    >
      <b>{no}</b>
      <span>
        {sections.map((section) => (
          <i key={section.a} style={fill(shareOf(state, section.problems))} />
        ))}
      </span>
      {shareOf(state, problems) === 1 && <Icon name="tick" />}
    </button>
  )
}

interface SectionTabProps {
  section: Section
  isHere: boolean
  onOpen(): void
}
function SectionTab({ section: { a, b, problems }, isHere, onOpen }: SectionTabProps) {
  const { t } = useI18n()
  const state = useSaved()
  const done = solvedIn(state, problems)
  return (
    <button
      type="button"
      aria-label={t('Задачи {a}–{b}', { a, b })}
      aria-current={isHere || undefined}
      onClick={onOpen}
    >
      <b>
        {a}–{b}
      </b>
      <span>{done === problems.length ? <Icon name="tick" /> : `${done}/${problems.length}`}</span>
      <i style={fill(shareOf(state, problems))} />
    </button>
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
      <b>
        {n}
        {isDone && <Icon name="tick" />}
      </b>
      <MiniBoard position={diagramOf(problem)} size={120} />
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
