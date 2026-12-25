// Стопка карточек: они лежат внахлёст, и та, на которую смотрят, поднимается над остальными.
import { useWidth } from '@tropa/ui'
import { type CSSProperties, type ReactNode, useRef } from 'react'
import styles from './Pile.module.css'

/** Ширина карточки и сколько от неё видно, когда сверху лежит следующая. */
const ROOMY = { card: 176, least: 116 }
const TIGHT = { card: 140, least: 92 }
/** Даже когда места много, соседние заходят друг на друга. */
const OVERLAP = 18

export function Pile({ items, label }: { items: { key: string; sheet: ReactNode }[]; label: string }) {
  const place = useRef<HTMLDivElement>(null)
  const width = useWidth(place)
  const { card, least } = width < 560 ? TIGHT : ROOMY
  const most = Math.max(1, Math.floor((width - card) / least) + 1)
  const rows = Math.ceil(items.length / most)
  const columns = Math.ceil(items.length / rows)
  const step = columns > 1 ? Math.min(card - OVERLAP, (width - card) / (columns - 1)) : card
  return (
    <div ref={place}>
      {width > 0 && (
        <ul
          className={styles['pile']}
          aria-label={label}
          style={
            {
              '--card': `${card}px`,
              '--step': `${Math.floor(step)}px`,
              '--columns': columns,
            } as CSSProperties
          }
        >
          {items.map(({ key, sheet }) => (
            <li key={key}>{sheet}</li>
          ))}
        </ul>
      )}
    </div>
  )
}
