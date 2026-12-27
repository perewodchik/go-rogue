import { Icon } from '@tropa/ui'
import { type MouseEvent, useEffect, useRef } from 'react'
import styles from './Keys.module.css'
import { formatPoint } from './scenarios.ts'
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
  hasArrows: boolean
  size: number
}
/** Прицел стоит: поставить камень, подвинуть или передумать. */
export function AimRow({ aim, hasArrows, size }: AimRowProps) {
  const { point, canPut, confirm, drop } = aim
  const place = formatPoint(point, size)
  return (
    <div className={styles['aim']}>
      <button type="button" className={styles['drop']} aria-label="Отмена" title="Отмена" onClick={drop}>
        <Icon name="close" />
      </button>
      {hasArrows && <Arrows aim={aim} />}
      <button
        type="button"
        className={styles['confirm']}
        disabled={!canPut}
        aria-label={canPut ? `Поставить ${place}` : `${place}: сюда нельзя`}
        onClick={confirm}
      >
        {canPut && <Icon name="tick" />}
        <span>
          {canPut && <em>Поставить </em>}
          {place}
          {!canPut && <em>: сюда нельзя</em>}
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
    <div className={styles['arrows']} role="group" aria-label="Сдвинуть камень">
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
