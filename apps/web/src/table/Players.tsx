import type { Color } from '@tropa/go'
import { otherColor } from '@tropa/go'
import { Bubble, cx, StoneDot } from '@tropa/ui'
import type { ReactNode } from 'react'
import styles from './Players.module.css'

/** Что написано на дощечке игрока. */
export interface PlayerPlate {
  name: string
  /** Сила, сколько взял камней, за доской ли. */
  note?: string
  /** Часы или счёт. */
  time?: string
  /** Под часами: периоды, байоёми. */
  extra?: string
  /** Время кончается. */
  low?: boolean
  /** Вместо одного камня: портрет с камнем в углу. */
  mark?: ReactNode
  className?: string
}
interface PlayersProps {
  plates: Record<Color, PlayerPlate>
  /** Кто сидит внизу. */
  bottom: Color
  /** Чья дощечка обведена. */
  active?: Color | null
  /** Строка между ними. На узком экране она под дощечками. */
  children?: ReactNode
  className?: string
}

/** Два игрока друг против друга. */
export function Players({ plates, bottom, active, children, className }: PlayersProps) {
  const plate = (color: Color) => <Plate color={color} {...plates[color]} active={active === color} />
  return (
    <div className={cx(styles['players'], className)}>
      {plate(otherColor(bottom))}
      {children}
      {plate(bottom)}
    </div>
  )
}

function Plate({
  color,
  name,
  note = '',
  time = '',
  extra,
  low,
  mark,
  active,
  className,
}: PlayerPlate & { color: Color; active: boolean }) {
  const look = cx(styles['plate'], active && styles['active'], low && styles['low'], className)
  return (
    <div className={look} data-side={color}>
      {mark ?? <StoneDot color={color} className={styles['stone']} />}
      <div>
        <b>{name}</b>
        <small>{note}</small>
      </div>
      <time>{time}</time>
      {extra && <em>{extra}</em>}
    </div>
  )
}

/** Строка между игроками: чей ход и что происходит. */
export function PlayersStatus({
  className,
  ...rest
}: {
  className?: string
  role?: 'status'
  children: ReactNode
}) {
  return <Bubble className={cx(styles['status'], className)} {...rest} />
}
