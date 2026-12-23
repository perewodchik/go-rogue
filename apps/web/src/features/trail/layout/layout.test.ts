import { districts } from '@tropa/content'
import { i18n, type Lang, LANGS } from '@tropa/i18n'
import { describe, expect, it } from 'vitest'
import { readGolden } from '../../../../../../tests/support/golden.ts'
import { STATES } from '../../../../../../tests/support/states.ts'
import type { Saved } from '../../../model/index.ts'
import { stopsOf } from '../stops.ts'
import { terrains } from '../terrain.ts'
import { frameOf, vistaOf } from './frame.ts'
import type { Box } from './geometry.ts'
import { layPlain } from './lay-plain.ts'
import { layRoad } from './lay-road.ts'
import type { Ruler } from './ruler.ts'

interface Sample {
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
const box = ({ x, y, w, h }: Box) => ({ x, y, w, h })
const spot = ({ x, y }: { x: number; y: number }) => ({ x, y })

function lay({ id, width, obstacles }: Sample) {
  const frame = frameOf(width)
  const place = { frame, vista: vistaOf(frame, terrains[id]), terrain: terrains[id] }
  const district = districts.find((one) => one.id === id)!
  return district.steps.length
    ? layRoad(stopsOf(state, district, i18n.now), place, ruler)
    : layPlain(place, obstacles.hard[1]!.h)
}

describe.each(Object.keys(LANGS) as Lang[])('Т-2 раскладка дороги совпадает с прототипом, %s', (lang) => {
  it.each(
    readGolden<Sample[]>(`trail-${lang}`).map((sample) => [`${sample.id} ${sample.width}`, sample] as const),
  )('%s', async (_, sample) => {
    await i18n.setLang(lang)
    const { vista, stops, signs, branches, stream, gate, road, soft, hard, low, length } = lay(sample)
    expect(vista).toMatchObject({
      left: sample.seat.left,
      top: sample.seat.top,
      low: sample.seat.low,
      x: sample.seat.x,
      wide: sample.seat.wide,
    })
    expect(stops.map(({ id, l, x, y, r, tag }) => ({ id, l, x, y, r, tag }))).toEqual(
      sample.nodes.map(({ id, l, x, y, r, tag }) => ({ id, l, x, y, r, tag: { ...box(tag), how: tag.how } })),
    )
    expect(signs.map(({ x, y, w }) => ({ x, y, w }))).toEqual(
      sample.signs.map(({ x, y, w }) => ({ x, y, w })),
    )
    expect(
      branches.map(({ x, y, stops, scene, board }) => [
        x,
        y,
        ...stops.map(spot),
        scene,
        spot(board),
        board.w,
      ]),
    ).toEqual(
      sample.spurs.map(({ x, y, pts, scene, board }) => [
        x,
        y,
        ...pts.map(spot),
        scene,
        spot(board),
        board.w,
      ]),
    )
    expect(stream && { ...spot(stream), wide: stream.wide }).toEqual(
      sample.stream ? { ...spot(sample.stream), wide: sample.stream.wide } : null,
    )
    expect(gate).toEqual({ x: sample.gate.x, y: sample.gate.y, side: sample.gate.s, scale: sample.gate.z })
    expect([road.length, low, length]).toEqual([sample.road.count, sample.low, sample.len])
    expect(road.filter((_, i) => i % 12 === 0)).toEqual(sample.road.points)
    expect(soft).toHaveLength(sample.obstacles.soft)
    expect(hard.map(box)).toEqual(sample.obstacles.hard.map(box))
  })
})
