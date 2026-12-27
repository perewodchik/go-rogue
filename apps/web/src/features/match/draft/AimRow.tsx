import { Icon } from '@tropa/ui'
import { type MouseEvent, useEffect, useRef } from 'react'
import styles from './Keys.module.css'
import { formatPoint, type SimOptions } from './scenarios.ts'
import type { Aim } from './use-aim.ts'

const HOLD = 350
const REPEAT = 90
const ARROWS = [
  { label: 'Влево', dx: -1, dy: 0, turn: 90 },
  { label: 'Вверх', dx: 0, dy: -1, turn: 180 },
  { label: 'Вниз', dx: 0, dy: 1, turn: 0 },
  { label: 'Вправо', dx: 1, dy: 0, turn: -90 },
]

interface AimRowProps {
  aim: Aim
  options: SimOptions
  size: number
  /** Рядом спрашивают, точно ли сдаётся: ход подождёт. */
  isAsked: boolean
}
/** Стрелки, если их включили, и подтверждение хода. */
export function AimRow({ aim, options, size, isAsked }: AimRowProps) {
  const { point, canPut, isMine, confirm } = aim
  const place = formatPoint(point, size)
  const wait = isAsked
    ? 'Сначала ответьте'
    : !isMine
      ? 'Ход соперника'
      : point
        ? `${place}: сюда нельзя`
        : 'Выберите пункт'
  return (
    <div className={styles['aim']} data-part data-aim>
      {options.arrows && <Arrows aim={aim} />}
      <button
        type="button"
        className={styles['confirm']}
        disabled={!canPut}
        aria-label={canPut ? `Поставить ${place}` : wait}
        onClick={confirm}
      >
        {canPut && <Icon name="tick" />}
        <span>
          {canPut && <em>Поставить </em>}
          {canPut ? place : wait}
        </span>
      </button>
    </div>
  )
}

/** Нажали и держат: прицел едет дальше сам. */
function Arrows({ aim }: { aim: Aim }) {
  const timer = useRef(0)
  const latest = useRef(aim)
  useEffect(() => void (latest.current = aim))
  const stop = () => clearTimeout(timer.current)
  useEffect(() => stop, [])
  const start = (dx: number, dy: number) => {
    const go = (next: number) => {
      latest.current.move(dx, dy)
      timer.current = window.setTimeout(() => go(REPEAT), next)
    }
    stop()
    go(HOLD)
  }
  return (
    <div className={styles['arrows']} role="group" aria-label="Стрелки прицела">
      {ARROWS.map(({ label, dx, dy, turn }) => (
        <button
          key={label}
          type="button"
          aria-label={label}
          disabled={!aim.isMine}
          onPointerDown={(event) => event.button === 0 && start(dx, dy)}
          onPointerUp={stop}
          onPointerLeave={stop}
          onPointerCancel={stop}
          onContextMenu={(event) => event.preventDefault()}
          // С клавиатуры указателя нет, приходит только нажатие.
          onClick={(event: MouseEvent) => event.detail === 0 && aim.move(dx, dy)}
        >
          <span style={{ rotate: `${turn}deg` }}>
            <Icon name="down" />
          </span>
        </button>
      ))}
    </div>
  )
}
