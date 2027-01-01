// Сборники: стопка карточек, сверху следующая задача.
import { type Cropped, MiniBoard } from '@tropa/board'
import { useI18n } from '@tropa/i18n'
import { Button } from '@tropa/ui'
import type { CSSProperties } from 'react'
import styles from './Decks.module.css'

export interface Deck {
  id: string
  color: string
  title: string
  about: string
  done: number
  of: number
  /** Без goal: вопрос об отмеченных камнях, а на карточке отметок не видно. */
  next: { n: number; goal?: string; position: Cropped }
  /** На какой части остановились. */
  part: { at: number; of: number }
  isOver: boolean
  solveNext(): void
  openList(): void
}

export const Decks = ({ decks }: { decks: Deck[] }) => (
  <ul className={styles['decks']}>
    {decks.map((deck) => (
      <DeckPlace key={deck.id} {...deck} />
    ))}
  </ul>
)

function DeckPlace(deck: Deck) {
  const { t } = useI18n()
  const { color, title, done, of, isOver } = deck
  return (
    <li className={styles['deck']} style={{ '--deck': color } as CSSProperties}>
      <TopCard {...deck} />
      <div className={styles['words']}>
        <h3>{title}</h3>
        <p>{t('Часть {a} из {n}', { a: deck.part.at, n: deck.part.of })}</p>
        <p>{t('Решено {k} из {n}', { k: done, n: of })}</p>
        {!isOver && <Button onClick={deck.solveNext}>{done ? t('Продолжить') : t('Начать')}</Button>}
        <button type="button" className={styles['list']} onClick={deck.openList}>
          {t('Открыть сборник')}
        </button>
      </div>
    </li>
  )
}

/** Сколько нерешённых задач в одной карточке стопки. */
const PER_CARD = 90
/** Толщина стопки показывает, сколько осталось. */
function thickness(left: number): string {
  const under = Math.ceil(left / PER_CARD)
  const edges = Array.from({ length: under }, (_, i) => {
    const color = i % 2 ? 'var(--paper2)' : 'color-mix(in srgb, var(--line), black 16%)'
    return `${i * 0.6 + 1}px ${i * 2 + 2}px 0 ${color}`
  })
  return [...edges, `4px ${under * 2 + 12}px 16px #0b17308c`].join(', ')
}
const TopCard = ({ next, done, of, solveNext }: Deck) => (
  <button
    type="button"
    className={styles['card']}
    style={{ boxShadow: thickness(of - done) }}
    onClick={solveNext}
  >
    <span>
      <b>{next.n}</b> {next.goal}
    </span>
    <MiniBoard position={next.position} size={200} />
  </button>
)
