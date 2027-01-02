// Сборники: стопка карточек и название. Нажимается всё целиком и открывает сборник, «Продолжить» уже внутри.
import { type Cropped, MiniBoard } from '@tropa/board'
import { useI18n } from '@tropa/i18n'
import type { CSSProperties } from 'react'
import styles from './Decks.module.css'

export interface Deck {
  id: string
  color: string
  author: string
  title: string
  done: number
  of: number
  /** Задача, до которой дошли: она сверху стопки. */
  position: Cropped
  /** Какая доля решена в каждой части. */
  parts: number[]
  open(): void
}

export const Decks = ({ decks }: { decks: Deck[] }) => (
  <ul className={styles['decks']}>
    {decks.map((deck) => (
      <DeckPlace key={deck.id} {...deck} />
    ))}
  </ul>
)

function DeckPlace({ color, author, title, done, of, position, parts, open }: Deck) {
  const { t } = useI18n()
  return (
    <li className={styles['deck']} style={{ '--deck': color } as CSSProperties}>
      <div className={styles['card']} style={{ boxShadow: thickness(of - done) }} aria-hidden="true">
        <span>{author}</span>
        <MiniBoard position={position} size={200} />
      </div>
      <div className={styles['words']}>
        <h3>
          <button type="button" onClick={open}>
            {title}
          </button>
        </h3>
        <p>{t('Решено {k} из {n}', { k: done, n: of })}</p>
        <span className={styles['parts']} aria-hidden="true">
          {parts.map((share, i) => (
            <i key={i} style={{ '--full': `${share * 100}%` } as CSSProperties} />
          ))}
        </span>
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
  return [...edges, `4px ${under * 2 + 12}px 16px var(--shade)`].join(', ')
}
