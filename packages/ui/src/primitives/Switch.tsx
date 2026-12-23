import styles from './Switch.module.css'

export interface SwitchProps {
  label: string
  on: boolean
  onChange(on: boolean): void
}

/** Включить и выключить. */
export function Switch({ label, on, onChange }: SwitchProps) {
  return (
    <label className={styles['switch']}>
      <input type="checkbox" checked={on} onChange={(event) => onChange(event.target.checked)} />
      <i className={styles['track']} />
      {label}
    </label>
  )
}
