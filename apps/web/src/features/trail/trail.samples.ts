// Образцы тропы и линейка из записанных замеров: раскладку и пейзаж можно посчитать без браузера.
import { districts } from '@tropa/content'
import { i18n } from '@tropa/i18n'
import { readGolden } from '../../../../../tests/support/golden.ts'
import { STATES } from '../../../../../tests/support/states.ts'
import type { Saved } from '../../model/index.ts'
import { frameOf, vistaOf } from './layout/frame.ts'
import type { Box } from './layout/geometry.ts'
import { layPlain } from './layout/lay-plain.ts'
import { layRoad } from './layout/lay-road.ts'
import type { Ruler } from './layout/ruler.ts'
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
    const width = widths[`800|${size}px|${text}`]
    if (width === undefined) throw new Error(`нет замера: ${size} ${text}`)
    return width
  },
  scene(look) {
    const [x, y, w, h] = boxes[looks.indexOf(SAME[look] ?? look)]!
    return { x: x!, y: y!, w: w!, h: h! }
  },
}
const state = STATES[5]!.state as Saved

export const districtOf = (id: Sample['id']) => districts.find((one) => one.id === id)!

/** Раскладка для строки образца. */
export function lay({ id, width, obstacles }: Sample) {
  const frame = frameOf(width)
  const place = { frame, vista: vistaOf(frame, terrains[id]), terrain: terrains[id] }
  const district = districtOf(id)
  return district.steps.length
    ? layRoad(stopsOf(state, district, i18n.now), place, ruler)
    : layPlain(place, obstacles.hard[1]!.h)
}
