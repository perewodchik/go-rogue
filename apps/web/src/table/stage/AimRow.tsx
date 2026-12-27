import { useI18n } from '@tropa/i18n'
import { Icon } from '@tropa/ui'
import { type MouseEvent, useEffect, useRef } from 'react'
import { pointName } from '../point-text.ts'
import styles from './Keys.module.css'
import type { Aim } from './use-aim.ts'

const HOLD = 350
const REPEAT = 90
const ARROWS = [
  { side: 'left', dx: -1, dy: 0, turn: 90 },
  { side: 'up', dx: 0, dy: -1, turn: 180 },
  { side: 'down', dx: 0, dy: 1, turn: 0 },
  { side: 'right', dx: 1, dy: 0, turn: -90 },
] as const

interface AimRowProps {
  aim: Aim
  hasArrows: boolean
  size: number
}
/** Прицел стоит: поставить камень, подвинуть или передумать. */
export function AimRow({ aim, hasArrows, size }: AimRowProps) {
  const { t } = useI18n()
  const { point, canPut, confirm, drop } = aim
  const p = point ? pointName(point, size) : ''
  const refusal = t('{p}: сюда нельзя', { p })
  return (
    <div className={styles['aim']}>
      <button
        type="button"
        className={styles['drop']}
        aria-label={t('Отмена')}
        title={t('Отмена')}
        onClick={drop}
      >
        <Icon name="close" />
      </button>
      {hasArrows && <Arrows aim={aim} />}
      <button
        type="button"
        className={styles['confirm']}
        disabled={!canPut}
        aria-label={canPut ? t('Поставить {p}', { p }) : refusal}
        onClick={confirm}
      >
        {canPut && <Icon name="tick" />}
        <span>
          {canPut && <em>{t('Поставить')} </em>}
          {p}
          {!canPut && <em>: {t('сюда нельзя')}</em>}
        </span>
      </button>
    </div>
  )
}

/** Нажали и держат: прицел едет дальше сам. */
function Arrows({ aim }: { aim: Aim }) {
  const { t } = useI18n()
  const labels = { left: t('Влево'), up: t('Вверх'), down: t('Вниз'), right: t('Вправо') }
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
    <div className={styles['arrows']} role="group" aria-label={t('Сдвинуть камень')}>
      {ARROWS.map(({ side, dx, dy, turn }) => (
        <button
          key={side}
          type="button"
          aria-label={labels[side]}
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
