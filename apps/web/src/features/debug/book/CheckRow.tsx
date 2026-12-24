import { Act } from '../parts.tsx'
import { apply } from '../redraw.ts'
import styles from './CheckRow.module.css'

interface CheckRowProps {
  name: string
  note: string
  isOn: boolean
  onChange(isOn: boolean): void
  /** Открыть это в книге. */
  onOpen(): void
}
export const CheckRow = ({ name, note, isOn, onChange, onOpen }: CheckRowProps) => (
  <div className={styles['row']}>
    <label>
      <input
        type="checkbox"
        aria-label={name}
        checked={isOn}
        onChange={({ target }) => apply(() => onChange(target.checked))}
      />
      <span>
        {name}
        <small>{note}</small>
      </span>
    </label>
    <Act aria-label={`Показать: ${name}`} onClick={onOpen}>
      Показать
    </Act>
  </div>
)
