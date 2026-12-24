// Конец дороги: она спускается мимо ворот, огибает их снизу и входит в них.
// Ворота стоят посередине страницы, над крышей табличка следующего района.
import type { Frame } from './frame.ts'
import { type Point, sweep } from './geometry.ts'
import type { GatePlace, Obstacle } from './types.ts'

const TURN = 26
/** Ворота в натуральную величину: высота и половина ширины по краю крыши. */
const GATE = { height: 250, half: 171 }
/** Табличка над крышей, когда она развёрнута. На телефоне она уже, но выше. */
export const SIGN = { w: 340, h: 204 }

export interface Tail {
  points: Point[]
  gate: GatePlace
  /** Самая нижняя точка дороги. */
  low: number
  /** Что здесь нельзя накрывать: подписи и сценки это обходят. */
  hard: Obstacle[]
}
/** last: радиус последнего камня. Нет камня: 0. */
export type LayTail = (x: number, y: number, frame: Frame, last: number) => Tail

/** Середина страницы: под ней стоят название района, меню и ворота. */
export const middleOf = ({ page, center }: Frame): number => page / 2 - center

export const layTail: LayTail = (x, y, frame, last) => {
  const { phone, width } = frame
  const narrow = width < 900
  const scale = phone ? 0.74 : narrow ? 0.94 : 1.08
  const road = phone ? 74 : narrow ? 88 : 98
  const middle = middleOf(frame)
  // На самом узком телефоне петля уже: дорога не должна уходить за край.
  const turn = Math.min(phone ? 74 : narrow ? 124 : 138, (width / 2 - road / 2 - 4) / 2)
  const near = Math.sign(x - middle) || 1
  const fits = Math.abs(middle + near * 2 * turn) + road / 2 + 8 <= width / 2
  const from = fits || phone ? near : -near
  const down = middle + from * 2 * turn

  // Чем дальше в сторону, тем длиннее спуск: иначе у широкой дороги излом вместо изгиба.
  const run = Math.max(phone ? 110 : 150, Math.PI * Math.sqrt((Math.abs(down - x) * road * 0.75) / 2))
  // Последний камень сбоку: табличка встаёт рядом с ним. Иначе она ниже места, где дорога ушла в сторону.
  const isAside = !!last && from === near && Math.abs(x - middle) > GATE.half * scale + last + 10
  const top = isAside ? -60 : last ? (from === near ? Math.max(110, run * 0.7) : run * 0.85 + 20) : 20
  const gate: GatePlace = { x: middle, y: y + top + SIGN.h + GATE.height * scale, side: -from, scale }
  const bottom = Math.max(gate.y + (phone ? 12 : 34), y + run)
  const deep = phone ? Math.max(54, turn * 0.86) : turn * 1.04

  const points = [...sweep(x, y, down, run), { x: down, y: bottom }]
  for (let i = 1; i <= TURN; i++) {
    const angle = (Math.PI * i) / TURN
    points.push({ x: down - from * turn * (1 - Math.cos(angle)), y: bottom + Math.sin(angle) * deep })
  }
  points.push({ x: gate.x, y: gate.y - 8 })
  return { points, gate, low: bottom + deep + road / 2 + 4, hard: [gateObstacle(gate), signObstacle(gate)] }
}

export const gateObstacle = ({ x, y, scale }: GatePlace): Obstacle => ({
  x: x - 142 * scale,
  y: y - 250 * scale,
  w: 284 * scale,
  h: 262 * scale,
})
export const signObstacle = ({ x, y, scale }: GatePlace): Obstacle => ({
  x: x - SIGN.w / 2,
  y: y - GATE.height * scale - SIGN.h,
  w: SIGN.w,
  h: SIGN.h,
})
