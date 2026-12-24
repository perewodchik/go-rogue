// Конец дороги: ворота и карточка следующего района. На широкой странице карточка стоит рядом с дверью,
// на одной высоте, и они посередине вдвоём. На телефоне карточка под воротами.
import type { Frame } from './frame.ts'
import { clamp, type Point, sweep } from './geometry.ts'
import type { GatePlace, Obstacle, TicketPlace } from './types.ts'

const TURN = 26
/** Ворота в натуральную величину: высота и половина ширины по краю крыши. */
const GATE = { height: 250, half: 171 }
/** Самая высокая карточка: с портретом и пояснением в четыре строки. */
export const TICKET = 290

export interface Tail {
  points: Point[]
  gate: GatePlace
  ticket: TicketPlace
  /** Самая нижняя точка дороги. */
  low: number
}
/** last: радиус последнего камня. Нет камня: 0. */
export type LayTail = (x: number, y: number, frame: Frame, last: number) => Tail

/** Середина страницы: под ней стоят название района, меню, а в конце дороги ворота с карточкой. */
export const middleOf = ({ page, center }: Frame): number => page / 2 - center

/** Дорога спускается мимо ворот, огибает их снизу и входит в них. */
export const layTail: LayTail = (x, y, frame, last) =>
  frame.phone ? tailOnPhone(x, y, frame, last) : tailOnPage(x, y, frame, last)

/** Дорога с той стороны, где последний камень, карточка с другой: петля под неё не заходит. */
const tailOnPage: LayTail = (x, y, frame, last) => {
  const { width } = frame
  const narrow = width < 900
  const scale = narrow ? 0.94 : 1.08
  const road = narrow ? 88 : 98
  const turn = narrow ? 124 : 138
  const half = GATE.half * scale
  const [card, gap] = narrow ? [272, 16] : [300, 32]

  const middle = middleOf(frame)
  const from = Math.sign(x - middle) || 1
  // Сколько занято по обе стороны от середины пары: там дорога, здесь карточка.
  const aside = (gap + card) / 2
  const onRoad = aside + 2 * turn + road / 2 + 4
  const onCard = aside + half + 12
  const pair =
    from > 0
      ? clamp(middle, onCard - width / 2, width / 2 - onRoad)
      : clamp(middle, onRoad - width / 2, width / 2 - onCard)
  const door = pair + from * aside
  const down = door + from * 2 * turn
  const run = runTo(x, down, road, 150)
  const isAside = Math.abs(x - door) > half + (last && last + 10)
  const above = isAside && last ? -36 : Math.max(110, run * 0.7)
  const gate: GatePlace = { x: door, y: y + above + GATE.height * scale, side: -from, scale }
  const bottom = Math.max(gate.y + 34, y + run)
  const ticket: TicketPlace = {
    x: pair - from * (half + gap / 2),
    y: gate.y - (GATE.height * scale) / 2,
    w: card,
    isBeside: true,
  }
  const loop = { x, y, run, down, from, turn, bottom, deep: turn * 1.04 }
  return { points: pointsOf(loop, gate), gate, ticket, low: bottom + loop.deep + 50 }
}

/** Рядом не встать: петля короткая, карточка сразу под ней. */
const tailOnPhone: LayTail = (x, y, frame, last) => {
  const { width, page } = frame
  const scale = 0.74
  const road = 74
  const middle = middleOf(frame)
  // На самом узком телефоне петля уже: дорога не должна уходить за край.
  const turn = Math.min(74, (width / 2 - road / 2 - 4) / 2)
  const from = Math.sign(x - middle) || 1
  const down = middle + from * 2 * turn
  const run = runTo(x, down, road, 110)
  const isAside = Math.abs(x - middle) > GATE.half * scale + (last && last + 10)
  const above = isAside ? -36 : Math.max(110, run * 0.7)
  const gate: GatePlace = { x: middle, y: y + above + GATE.height * scale, side: -from, scale }
  const bottom = Math.max(gate.y + 12, y + run)
  const loop = { x, y, run, down, from, turn, bottom, deep: Math.max(54, turn * 0.86) }
  const low = bottom + loop.deep + road / 2 + 4
  const ticket: TicketPlace = { x: middle, y: low + 12, w: Math.min(340, page - 32), isBeside: false }
  return { points: pointsOf(loop, gate), gate, ticket, low }
}

/** Чем дальше в сторону, тем длиннее спуск: иначе у широкой дороги излом вместо изгиба. */
const runTo = (x: number, down: number, road: number, least: number) =>
  Math.max(least, Math.PI * Math.sqrt((Math.abs(down - x) * road * 0.75) / 2))

interface Loop {
  x: number
  y: number
  run: number
  /** Где дорога идёт вниз, с какой это стороны от ворот и радиус петли. */
  down: number
  from: number
  turn: number
  /** Откуда начинается петля и насколько она глубока. */
  bottom: number
  deep: number
}
function pointsOf({ x, y, run, down, from, turn, bottom, deep }: Loop, gate: GatePlace): Point[] {
  const points = [...sweep(x, y, down, run), { x: down, y: bottom }]
  for (let i = 1; i <= TURN; i++) {
    const angle = (Math.PI * i) / TURN
    points.push({ x: down - from * turn * (1 - Math.cos(angle)), y: bottom + Math.sin(angle) * deep })
  }
  points.push({ x: gate.x, y: gate.y - 8 })
  return points
}

export const gateObstacle = ({ x, y, scale }: GatePlace): Obstacle => ({
  x: x - 142 * scale,
  y: y - 250 * scale,
  w: 284 * scale,
  h: 262 * scale,
})
/** Карточка рядом с воротами: подписи и сценки обходят и её. */
export const ticketObstacles = ({ x, y, w, isBeside }: TicketPlace): Obstacle[] =>
  isBeside ? [{ x: x - w / 2 - 8, y: y - TICKET / 2 - 8, w: w + 16, h: TICKET + 24 }] : []
