import { i18n, type Lang, LANGS } from '@tropa/i18n'
import { describe, expect, it } from 'vitest'
import { readGolden } from '../../../../../../tests/support/golden.ts'
import { districtOf, isRelaid, lay, layAsBefore, type Sample } from '../trail.samples.ts'
import { around, type Box, cross } from './geometry.ts'

const box = ({ x, y, w, h }: Box) => ({ x, y, w, h })
const spot = ({ x, y }: { x: number; y: number }) => ({ x, y })

describe.each(Object.keys(LANGS) as Lang[])('Т-2 раскладка дороги совпадает с прототипом, %s', (lang) => {
  it.each(
    readGolden<Sample[]>(`trail-${lang}`)
      .filter((sample) => !isRelaid(sample))
      .map((sample) => [`${sample.id} ${sample.width}`, sample] as const),
  )('%s', async (_, sample) => {
    await i18n.setLang(lang)
    const { vista, stops, signs, branches, stream, gate, road, soft, hard, low, length } = layAsBefore(sample)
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

// Как это видит игрок: веток с записками нет, у соперника под именем счёт записок. На телефоне мелкие подписи
// крупнее, чем в прототипе, а новых районов там не было. Поэтому сверяемся не с образцом, а с правилом.
describe.each(Object.keys(LANGS) as Lang[])(
  'Находки 17 и 18, замечание 19: подписи не наезжают, %s',
  (lang) => {
    it.each(
      readGolden<Sample[]>(`trail-${lang}`)
        .filter(({ id }) => districtOf(id).steps.length)
        .map((sample) => [`${sample.id} ${sample.width}`, sample] as const),
    )('%s', async (_, sample) => {
      await i18n.setLang(lang)
      const { stops, branches } = lay(sample)
      const bad = stops.flatMap(({ id, tag }) => [
        ...branches
          .filter(
            ({ board }) =>
              cross(tag, { x: board.x - board.w / 2, y: board.y, w: board.w, h: 32 }) > 0.02 * tag.w * tag.h,
          )
          .map(({ board }) => `${id} на дощечке ${Math.round(board.x)}`),
        ...(Math.max(-tag.x, tag.x + tag.w) > sample.width / 2 ? [`${id} за краем`] : []),
        ...stops.flatMap((other) => {
          if (other.id === id) return []
          const share = (over: number) => over / (tag.w * tag.h)
          const stone = share(cross(tag, around(other.x, other.y, other.r)))
          const label = share(cross(tag, other.tag))
          // Угол подписи может зайти в пустой угол рамки вокруг круглого камня.
          return stone + label > 0.05 ? [`${id} на ${other.id}: ${(stone + label).toFixed(2)}`] : []
        }),
      ])
      expect(bad).toEqual([])
    })
  },
)
