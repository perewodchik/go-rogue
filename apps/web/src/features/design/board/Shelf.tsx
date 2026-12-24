import { cx } from '@tropa/ui'
import styles from './board.module.css'

export interface Look {
  id: string
  name: string
  note: string
  /** Значение background. */
  picture: string
}
interface ShelfProps {
  label: string
  looks: Look[]
  value: string
  onChange(id: string): void
  isWide?: boolean
}

/** Полка с образцами: выбранный ложится на стенд. */
export function Shelf({ label, looks, value, onChange, isWide }: ShelfProps) {
  return (
    <div className={cx(styles['shelf'], isWide && styles['wide'])} role="radiogroup" aria-label={label}>
      {looks.map(({ id, name, note, picture }) => (
        <button key={id} type="button" role="radio" aria-checked={id === value} onClick={() => onChange(id)}>
          <i style={{ background: `${picture} 50% / cover` }} />
          <b>{name}</b>
          <code>{id}</code>
          <small>{note}</small>
        </button>
      ))}
    </div>
  )
}
