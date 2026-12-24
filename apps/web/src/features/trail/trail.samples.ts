// Образцы тропы и линейка из записанных замеров: раскладку и пейзаж можно посчитать без браузера.
import { districts } from '@tropa/content'
import { i18n } from '@tropa/i18n'
import { readGolden } from '../../../../../tests/support/golden.ts'
import { ADDED_DISTRICTS } from '../../../../../tests/support/added.ts'
import { STATES } from '../../../../../tests/support/states.ts'
import type { Saved } from '../../model/index.ts'
import { frameOf, vistaOf } from './layout/frame.ts'
import type { Box } from './layout/geometry.ts'
import { layPlain } from './layout/lay-plain.ts'
import { layRoad, type Place } from './layout/lay-road.ts'
import type { Ruler } from './layout/ruler.ts'
import type { LayTail } from './layout/tail.ts'
import { stopsOf } from './stops.ts'
import { terrains } from './terrain.ts'

export interface Sample {
  width: number
  id: keyof typeof terrains
  nodes: { id: string; l: number; x: number; y: number; r: number; tag: Box & { how: string } }[]
  signs: { x: number; y: number; w: number }[]
  spurs: { x: number; y: number; pts: Box[]; scene: Box; board: Box }[]
  stream?: { x: number; y: number; wide: number }
  gate: { x: number; y: number; s: number; z: number }
  low: number
  len: number
  road: { count: number; points: object[] }
  obstacles: { soft: number; hard: Box[] }
  height: number
  art: { length: number; hash: string }
  seat: { left: number; top: number; low: number; x: number; wide: number }
}
const widths = readGolden<Record<string, number>>('text-widths')
const boxes = Object.values(readGolden<Record<string, number[]>>('scene-boxes'))
/** Замеры лежат в том порядке, в каком сценки впервые встретились. Маски нарисованы как фонари у чайной. */
const SAME: Record<string, string> = { masks: 'eyes' }
const looks = [
  ...new Set(districts.flatMap((district) => district.branches.map(({ look }) => SAME[look] ?? look))),
]
const ruler: Ruler = {
  text(text, size) {
    // Мелкие подписи телефона прототип мерил в 13 px, теперь они 14: пересчитываем.
    const small = widths[`800|13px|${text}`]
    const about = small ? (small * size) / 13 : text.length * size * 0.56
    return widths[`800|${size}px|${text}`] ?? about
  },
  scene(look) {
    const [x, y, w, h] = boxes[looks.indexOf(SAME[look] ?? look)]!
    return { x: x!, y: y!, w: w!, h: h! }
  },
}
const state = STATES[5]!.state as Saved

export const districtOf = (id: Sample['id']) => districts.find((one) => one.id === id)!

/**
 * Дорога, которой в прототипе не было: телефонная с крупными подписями (находки 17 и 18) и все новые районы.
 * Её сверяем не с образцом, а с правилом.
 */
export const isRelaid = ({ id, width }: Sample): boolean =>
  !!districtOf(id).steps.length && (width <= 760 || ADDED_DISTRICTS.includes(id))

/**
 * Конец дороги, как в прототипе. В приложении ворота нарочно стоят посередине страницы, замечание 7.
 * С этим концом сверяется всё остальное.
 */
export const oldTail: LayTail = (x, y, { phone, width }) => {
  const narrow = width < 900
  const turn = phone ? 74 : narrow ? 124 : 138
  const side = -Math.sign(x) || 1
  const bottom = y + (phone ? 262 : 268)
  const points = [y, y + 60, bottom].map((down) => ({ x, y: down }))
  for (let i = 1; i <= 26; i++) {
    const angle = (Math.PI * i) / 26
    points.push({ x: x + side * turn * (1 - Math.cos(angle)), y: bottom + Math.sin(angle) * turn * 1.04 })
  }
  const gate = { x: x + side * 2 * turn, y: bottom - 34, side, scale: phone ? 0.74 : narrow ? 0.94 : 1.08 }
  points.push({ x: gate.x, y: gate.y - 8 })
  const low = bottom + turn * 1.04 + 50
  return { points, gate, ticket: { x: gate.x, y: low + 14, w: 300, isBeside: false }, low }
}

/** Раскладка для строки образца. */
export function lay({ id, width, obstacles }: Sample, tail?: LayTail) {
  const frame = frameOf(width)
  const place: Place = {
    frame,
    vista: vistaOf(frame, terrains[id]),
    terrain: terrains[id],
    ...(tail && { tail }),
  }
  const district = districtOf(id)
  return district.steps.length
    ? layRoad(stopsOf(state, district, i18n.now), place, ruler)
    : layPlain(place, obstacles.hard[1]!.h)
}
