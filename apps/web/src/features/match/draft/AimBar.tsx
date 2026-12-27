import type { Point } from '@tropa/go'
import { Button } from '@tropa/ui'
import type { Match, PlayCard } from '../match.ts'
import { formatPoint, type SimMode, type SimOptions } from './scenarios.ts'
import styles from './SimStage.module.css'

export interface BottomRowProps {
  mode: SimMode
  card: PlayCard
  match: Match
  options: SimOptions
  aimed: Point | null
  size: number
  canAim: boolean
  onMove(dx: number, dy: number): void
  onConfirm(): void
}

/** Всегда строго ОДИН ряд кнопок под доской, без нагромождения в два этажа. */
export function SingleBottomRow({
  mode,
  card,
  match,
  options,
  aimed,
  size,
  canAim,
  onMove,
  onConfirm,
}: BottomRowProps) {
  if (card.resigning)
    return (
      <div className={styles['actions']}>
        <Button onClick={() => match.press('stay')}>Играть дальше</Button>
        <Button variant="primary" onClick={() => match.press('flag')}>
          Сдаться
        </Button>
      </div>
    )
  if (options.arrows) return <AimBar {...{ options, aimed, size, onMove, onConfirm }} disabled={!canAim} />
  if (options.confirm)
    return (
      <ConfirmOnlyRow
        busy={card.busy}
        aimed={aimed}
        size={size}
        canAim={canAim}
        onPass={() => match.press('pass')}
        onConfirm={onConfirm}
      />
    )
  return (
    <div className={styles['actions']}>
      {mode === 'bot' && <Button onClick={() => match.press('resign')}>Сдаться</Button>}
      {mode === 'fox' && (
        <Button disabled={card.busy} onClick={() => match.press('fan')}>
          Посчитать
        </Button>
      )}
      {(mode === 'ogs' || mode === 'friend') && (
        <Button disabled={card.busy || !card.canTakeBack} onClick={() => match.press('sand')}>
          Вернуть ход
        </Button>
      )}
      <Button variant="primary" disabled={card.busy} onClick={() => match.press('pass')}>
        Пас
      </Button>
    </div>
  )
}

export function ConfirmOnlyRow(props: {
  busy: boolean
  aimed: Point | null
  size: number
  canAim: boolean
  onPass(): void
  onConfirm(): void
}) {
  const { busy, aimed, size, canAim, onPass, onConfirm } = props
  const coords = formatPoint(aimed, size)
  return (
    <div className={styles['confirmRow']}>
      <Button disabled={busy} onClick={onPass}>
        Пас
      </Button>
      <button type="button" className={styles['confirmBtn']} disabled={!canAim || !aimed} onClick={onConfirm}>
        {coords ? `Поставить ${coords}` : 'Нажмите на доску'}
      </button>
    </div>
  )
}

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
