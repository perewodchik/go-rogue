import type { Point } from '@tropa/go'
import { formatPoint, type SimOptions } from './scenarios.ts'
import styles from './SimStage.module.css'

export function AimBar(props: {
  options: SimOptions
  aimed: Point | null
  size: number
  disabled: boolean
  onMove(dx: number, dy: number): void
  onConfirm(): void
}) {
  const { options, aimed, size, disabled, onMove, onConfirm } = props
  if (!options.arrows && !options.confirm) return null
  const coords = formatPoint(aimed, size)
  return (
    <div className={styles['aimBar']}>
      {options.arrows && (
        <div className={styles['dpad']} role="group" aria-label="Клавиатура прицела">
          <button type="button" disabled={disabled} aria-label="Влево" onClick={() => onMove(-1, 0)}>
            ←
          </button>
          <button type="button" disabled={disabled} aria-label="Вверх" onClick={() => onMove(0, -1)}>
            ↑
          </button>
          <button type="button" disabled={disabled} aria-label="Вниз" onClick={() => onMove(0, 1)}>
            ↓
          </button>
          <button type="button" disabled={disabled} aria-label="Вправо" onClick={() => onMove(1, 0)}>
            →
          </button>
        </div>
      )}
      <button
        type="button"
        className={styles['confirmBtn']}
        disabled={disabled || !aimed}
        onClick={onConfirm}
      >
        {coords ? `Поставить ${coords}` : 'Нажмите на доску'}
      </button>
    </div>
  )
}
