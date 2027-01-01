// Черновик страницы сборника: весь сборник на одном экране. Задача это камень: решённые залиты,
// пропущенные выделены, на месте номера без задачи точка. Рядом карточка задачи, на которую навели,
// а пока не навели, той, с которой продолжать. Сам стол кладёт app.
import { MiniBoard } from '@tropa/board'
import { type LifeBookId, lifeBooks, type LifeProblem } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { Button, cx, Icon } from '@tropa/ui'
import { type CSSProperties, type KeyboardEvent, useRef, useState } from 'react'
import { useSaved } from '../../../model/index.ts'
import { useMedia } from '../../../platform/index.ts'
import { solveLife } from '../decks.ts'
import { diagramOf } from '../diagram.ts'
import { toDrills } from '../links.ts'
import { isSolved, placeIn, sets, slotsOf, solvedIn } from '../sets.ts'
import { bookWords, gapText, goalText } from '../words.ts'
import styles from './LifeMapDraft.module.css'

/** Камней в ряду: на компьютере и на телефоне. */
const COLUMNS: Record<LifeBookId, readonly [number, number]> = { cho: [30, 20], senseis: [15, 10] }
/** Через сколько рядов подписан номер. */
const LABEL_EVERY = 5

export default function LifeMapDraft({ book }: { book: LifeBookId }) {
  const { t } = useI18n()
  const state = useSaved()
  const all = lifeBooks[book]
  const { next, skipped } = placeIn(state, book)
  const start = (next ?? all[0]!).n
  // Навели мышью: пока она на камне. Выбрали касанием или клавишами: до другого выбора.
  const [pointed, setPointed] = useState<number | null>(null)
  const [picked, setPicked] = useState<number | null>(null)
  const shown = pointed ?? picked ?? start
  const { heading, credits } = bookWords(book)
  return (
    <div className={styles['place']}>
      <header className={styles['head']}>
        <a {...toDrills()}>
          <Icon name="stepBack" />
          {t('Практика')}
        </a>
        <h1>{heading}</h1>
        <p>{t('Решено {k} из {n}', { k: solvedIn(state, all), n: all.length })}</p>
      </header>
      <div className={styles['body']}>
        <aside className={styles['side']}>
          <Shown n={shown} problem={all.find(({ n }) => n === shown)} isNext={!!next && shown === start} />
          {skipped.length > 0 && (
            <Button className={styles['skipped']} onClick={() => solveLife(skipped[0]!)}>
              <i />
              {t('Пропущенные: {n}', { n: skipped.length })}
            </Button>
          )}
        </aside>
        <StoneMap book={book} shown={shown} onPoint={setPointed} onPick={setPicked} />
      </div>
      <p className={styles['source']}>{credits}</p>
    </div>
  )
}

/** Карточка задачи. Сесть за неё можно и нажав на саму карточку. */
function Shown({ n, problem, isNext }: { n: number; problem: LifeProblem | undefined; isNext: boolean }) {
  const { t } = useI18n()
  const state = useSaved()
  if (!problem)
    return (
      <div className={styles['card']}>
        <b>{n}</b>
        <p>{gapText(n)}</p>
      </div>
    )
  const begin = () => solveLife(problem)
  return (
    <>
      <button type="button" className={styles['card']} tabIndex={-1} aria-hidden onClick={begin}>
        <b>
          {n}
          {isSolved(state, problem) && <Icon name="tick" />}
        </b>
        <MiniBoard position={diagramOf(problem)} size={240} />
        {/* Отметок на рисунке нет, поэтому и слов о них тоже. */}
        <span>{!problem.target && goalText(problem)}</span>
      </button>
      <Button variant="primary" className={styles['go']} onClick={begin}>
        {isNext && solvedIn(state, lifeBooks[problem.book]) ? t('Продолжить') : t('Решать')}
      </Button>
    </>
  )
}

interface StoneMapProps {
  book: LifeBookId
  shown: number
  onPoint(n: number | null): void
  onPick(n: number): void
}
function StoneMap({ book, shown, onPoint, onPick }: StoneMapProps) {
  const { t } = useI18n()
  const state = useSaved()
  const [slots] = useState(() => sets[book].flatMap(slotsOf))
  const columns = COLUMNS[book][useMedia('(max-width: 760px)') ? 1 : 0]
  const { skipped } = placeIn(state, book)
  const map = useRef<HTMLDivElement>(null)
  const isMouse = useRef(false)
  /** Стрелками ходят по камням, как по доске. */
  const step = (event: KeyboardEvent) => {
    const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns, ArrowDown: columns }[event.key]
    const to = by && slots[slots.findIndex(({ n }) => n === shown) + by]
    if (!to) return
    event.preventDefault()
    onPick(to.n)
    map.current?.querySelector<HTMLElement>(`[data-n="${to.n}"]`)?.focus()
  }
  const lookOf = (problem: LifeProblem | undefined) => {
    if (!problem) return 'gap'
    if (isSolved(state, problem)) return 'solved'
    return skipped.includes(problem) ? 'debt' : 'left'
  }
  return (
    <div
      ref={map}
      role="group"
      aria-label={t('Все задачи')}
      className={styles['map']}
      style={{ '--columns': columns } as CSSProperties}
      onKeyDown={step}
      onPointerLeave={() => onPoint(null)}
    >
      {slots.map(({ n, problem }, i) => (
        <button
          key={n}
          type="button"
          data-n={n}
          data-label={i % (columns * LABEL_EVERY) ? undefined : n}
          tabIndex={n === shown ? 0 : -1}
          className={cx(styles['stone'], styles[lookOf(problem)], n === shown && styles['shown'])}
          aria-label={problem ? t('Задача {n}', { n }) : `${t('Задача {n}', { n })}. ${gapText(n)}`}
          onPointerEnter={({ pointerType }) => pointerType === 'mouse' && onPoint(n)}
          onPointerDown={({ pointerType }) => void (isMouse.current = pointerType === 'mouse')}
          onClick={({ detail }) => {
            // Мышью задачу уже разглядели, касанием сначала смотрят. detail 0: нажали клавишей.
            if (problem && (isMouse.current || !detail)) solveLife(problem)
            else onPick(n)
          }}
        />
      ))}
    </div>
  )
}
