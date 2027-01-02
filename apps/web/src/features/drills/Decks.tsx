// Сборники: книжка, рядом название и сколько решено. Нажимается всё целиком.
import { useI18n } from '@tropa/i18n'
import type { CSSProperties } from 'react'
import { BookArt, type CoverId } from './BookArt.tsx'
import styles from './Decks.module.css'

export interface Deck {
  id: string
  cover: CoverId
  author: string
  title: string
  done: number
  of: number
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

function DeckPlace({ cover, author, title, done, of, parts, open }: Deck) {
  const { t } = useI18n()
  return (
    <li className={styles['deck']}>
      <BookArt cover={cover} author={author} tasks={of} isBegun={done > 0} />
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
