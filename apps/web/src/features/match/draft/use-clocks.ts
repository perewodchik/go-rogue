import { otherColor, type Color } from '@tropa/go'
import { useEffect, useState } from 'react'
import { clockText, type StageClock } from '../../../table/index.ts'
import type { SimMode } from './scenarios.ts'

/** Часы с бё-ёми: сначала основное время, потом periods раз по PERIOD секунд. */
interface Clock {
  left: number
  periods: number
  /** Основное время кончилось. */
  inPeriods: boolean
}
type Clocks = Record<Color, Clock>

const PERIOD = 30
const HURRY = 10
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
function tick({ left, periods, inPeriods }: Clock): Clock {
  if (left > 1) return { left: left - 1, periods, inPeriods }
  return { left: PERIOD, periods: inPeriods ? Math.max(1, periods - 1) : periods, inPeriods: true }
}
/** Сходил в бё-ёми: период начинается заново. */
const rest = (clock: Clock): Clock => (clock.inPeriods ? { ...clock, left: PERIOD } : clock)

const plate = ({ left, periods }: Clock): StageClock => ({
  time: clockText(left),
  note: `${periods}×${PERIOD}`,
  about: `Бё-ёми: ${periods} по ${PERIOD} секунд`,
  seconds: left,
  isLow: left <= HURRY,
})

/** Идут у того, чей ход. null: часов нет. */
export function useClocks(mode: SimMode, turn: Color | null): Record<Color, StageClock> | null {
  const [clocks, setClocks] = useState<Clocks | null>(() => (mode === 'bot' ? null : START[mode]))
  useEffect(() => {
    if (!turn || mode === 'bot') return
    const other = otherColor(turn)
    setClocks((old) => old && { ...old, [other]: rest(old[other]) })
    const timer = setInterval(() => setClocks((old) => old && { ...old, [turn]: tick(old[turn]) }), 1000)
    return () => clearInterval(timer)
  }, [mode, turn])
  return clocks && { B: plate(clocks.B), W: plate(clocks.W) }
}
