import { otherColor, type Color } from '@tropa/go'
import { useEffect, useState } from 'react'
import { knock } from '../../../model/index.ts'
import type { SimMode } from './scenarios.ts'

/** Часы с бё-ёми: сначала основное время, потом periods раз по PERIOD секунд. */
export interface Clock {
  left: number
  periods: number
  /** Основное время кончилось. */
  inPeriods: boolean
}
type Clocks = Record<Color, Clock>

export const PERIOD = 30
const START: Record<Exclude<SimMode, 'bot'>, Clocks> = {
  friend: main(278, 254),
  ogs: main(278, 254),
  fox: {
    B: { left: 26, periods: 3, inPeriods: true },
    W: { left: 29, periods: 3, inPeriods: true },
  },
}
function main(black: number, white: number): Clocks {
  const clock = (left: number): Clock => ({ left, periods: 3, inPeriods: false })
  return { B: clock(black), W: clock(white) }
}

/** Последний период в симуляции не кончается: проигрыша по времени здесь нет. */
export function tick({ left, periods, inPeriods }: Clock): Clock {
  if (left > 1) return { left: left - 1, periods, inPeriods }
  return { left: PERIOD, periods: inPeriods ? Math.max(1, periods - 1) : periods, inPeriods: true }
}
/** Сходил в бё-ёми: период начинается заново. */
export const rest = (clock: Clock): Clock => (clock.inPeriods ? { ...clock, left: PERIOD } : clock)

/** Идут у того, чей ход. null: часов нет или партия стоит. */
export function useClocks(mode: SimMode, turn: Color | null): Clocks | null {
  const [clocks, setClocks] = useState<Clocks | null>(() => (mode === 'bot' ? null : START[mode]))
  useEffect(() => {
    if (!turn || mode === 'bot') return
    const other = otherColor(turn)
    setClocks((old) => old && { ...old, [other]: rest(old[other]) })
    const timer = setInterval(() => setClocks((old) => old && { ...old, [turn]: tick(old[turn]) }), 1000)
    return () => clearInterval(timer)
  }, [mode, turn])
  return clocks
}

const LAST = 5
/** Последние секунды своего хода слышно, даже если смотришь на доску. */
export function useHurry(clock: Clock | null, isOn: boolean): void {
  const left = clock?.left ?? 0
  useEffect(() => {
    if (isOn && left > 0 && left <= LAST) knock(0.35)
  }, [isOn, left])
}
