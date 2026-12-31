// Конец дороги: он одинаковый у всех районов. Последний камень слева над воротами, дорога спускается
// мимо них, огибает снизу и входит. Справа у подножия ворот показатель главы: там дороги нет никогда.
// Ворота стоят посередине страницы, над крышей табличка следующего района.
import { type Frame, sizesOf } from './frame.ts'
import { bezier, type Point } from './geometry.ts'
import type { GatePlace, Obstacle, RoadLayout } from './types.ts'

const TURN = 26
/** Ворота в натуральную величину: высота и половина ширины у подножия. */
const GATE = { height: 250, foot: 142 }
/** Табличка над крышей, когда она развёрнута. На телефоне она уже, но выше. */
export const SIGN = { w: 340, h: 204 }
/** Самое узкое поле, на котором последний камень ещё помещается с краю телефона. */
const EDGE = 98

interface Shape {
  /** Величина ворот. */
  scale: number
  /** Половина петли: от спуска до середины ворот две таких. */
  turn: number
  /** Глубина петли и насколько она начинается ниже подножия ворот. */
  deep: number
  under: number
  /** На сколько последний камень левее середины ворот и сколько от него вниз до таблички. */
  last: number
  top: number
  /** Радиус показателя главы и сколько до него от подножия ворот. */
  badge: number
  beside: number
}
const SHAPES = {
  // На телефоне петля мелкая, со скруглёнными углами: под воротами не остаётся пустого места.
  phone: { scale: 0.74, turn: 74, deep: 54, under: -14, last: 88, top: 106, badge: 28, beside: 28 },
  narrow: { scale: 0.94, turn: 124, deep: 129, under: 34, last: 248, top: 40, badge: 34, beside: 36 },
  wide: { scale: 1.08, turn: 138, deep: 144, under: 34, last: 276, top: 40, badge: 38, beside: 36 },
} satisfies Record<string, Shape>

function shapeOf(frame: Frame): Shape {
  const { phone, width } = frame
  if (!phone) return width < 900 ? SHAPES.narrow : SHAPES.wide
  // На самом узком телефоне и петля, и камень ближе к воротам: дорога не должна уходить за край.
  const { turn, last } = SHAPES.phone
  const { road } = sizesOf(frame)
  return {
    ...SHAPES.phone,
    turn: Math.min(turn, (width / 2 - road / 2 - 4) / 2),
    last: Math.min(last, width / 2 - EDGE),
  }
}

export interface Tail {
  points: Point[]
  gate: GatePlace
  badge: RoadLayout['badge']
  /** Самая нижняя точка дороги. */
  low: number
  /** Что здесь нельзя накрывать: подписи и сценки это обходят. */
  hard: Obstacle[]
}
/** Середина страницы: под ней стоят название района, меню и ворота. */
export const middleOf = ({ page, center }: Frame): number => page / 2 - center
/** Где стоит последний камень: сюда приходит последняя дуга дороги. */
export const lastX = (frame: Frame): number => middleOf(frame) - shapeOf(frame).last

/** y: высота последнего камня. */
export function layTail(y: number, frame: Frame): Tail {
  const { scale, turn, deep, under, last, top, badge: r, beside } = shapeOf(frame)
  const middle = middleOf(frame)
  const gate: GatePlace = { x: middle, y: y + top + SIGN.h + GATE.height * scale, scale }
  const down = middle - 2 * turn
  const bottom = gate.y + under
  const x = middle - last
  const across = Math.min(deep, turn)
  const points = [
    ...bezier([x, y], [x, y + 100], [down, y + 126], [down, y + 280]),
    { x: down, y: bottom },
    ...Array.from({ length: TURN }, (_, i) => {
      const angle = (Math.PI * (i + 1)) / TURN
      const aside = across * (1 - Math.abs(Math.cos(angle)))
      return {
        x: i + 1 > TURN / 2 ? middle - aside : down + aside,
        y: bottom + Math.sin(angle) * deep,
      }
    }),
    { x: gate.x, y: gate.y - 8 },
  ]
  const room = frame.width / 2 - middle - r - 6
  const badge = { x: middle + Math.min(GATE.foot * scale + beside + r, room), y: gate.y - r, r }
  return {
    points,
    gate,
    badge,
    low: bottom + deep + sizesOf(frame).road / 2 + 4,
    hard: [gateObstacle(gate), signObstacle(gate), { x: badge.x - r, y: badge.y - r, w: 2 * r, h: 2 * r }],
  }
}

export const gateObstacle = ({ x, y, scale }: GatePlace): Obstacle => ({
  x: x - GATE.foot * scale,
  y: y - GATE.height * scale,
  w: 2 * GATE.foot * scale,
  h: 262 * scale,
})
export const signObstacle = ({ x, y, scale }: GatePlace): Obstacle => ({
  x: x - SIGN.w / 2,
  y: y - GATE.height * scale - SIGN.h,
  w: SIGN.w,
  h: SIGN.h,
})
