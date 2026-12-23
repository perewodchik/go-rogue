import { i18n, type Lang, LANGS } from '@tropa/i18n'
import { describe, expect, it } from 'vitest'
import { readGolden } from '../../../../../../tests/support/golden.ts'
import { lay, type Sample } from '../trail.samples.ts'
import type { Box } from './geometry.ts'

const box = ({ x, y, w, h }: Box) => ({ x, y, w, h })
const spot = ({ x, y }: { x: number; y: number }) => ({ x, y })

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
