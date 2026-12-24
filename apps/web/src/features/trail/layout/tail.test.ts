// Замечание 7: ворота и карточка «Дальше по дороге» стоят посередине страницы,
// дорога входит в них петлёй снизу.
import { describe, expect, it } from 'vitest'
import { districts } from '@tropa/content'
import { readGolden } from '../../../../../../tests/support/golden.ts'
import { lay, oldTail, type Sample } from '../trail.samples.ts'
import { cross } from './geometry.ts'
import { gateObstacle } from './tail.ts'

const last = districts.at(-1)!.id
const samples = readGolden<Sample[]>('trail-ru').filter(({ id }) => id !== last)

describe.each(samples.map((sample) => [`${sample.id} ${sample.width}`, sample] as const))(
  '%s',
  (_, sample) => {
    const now = lay(sample)
    const { gate, road, frame, sizes, low } = now
    it('ворота посередине страницы, сколько бы колонок ни стояло по бокам', () => {
      expect(frame.center + gate.x).toBeCloseTo(frame.page / 2, 5)
    })
    it('дорога огибает ворота снизу, входит в них и не уходит за край', () => {
      const end = road.at(-1)!
      expect(end).toMatchObject({ x: gate.x, y: gate.y - 8 })
      const tail = road.filter(({ l }) => l > (now.stops.at(-1)?.l ?? Infinity))
      expect(Math.max(...road.map(({ y }) => y))).toBeGreaterThan(gate.y + 60)
      expect(low).toBeGreaterThan(gate.y + 60)
      for (const { x } of tail) expect(Math.abs(x) + sizes.road / 2).toBeLessThanOrEqual(frame.width / 2)
    })
    it('ворота не накрывают камни и подписи', () => {
      const box = gateObstacle(gate)
      const over = now.stops.filter(
        ({ x, y, r, tag }) => cross(box, { x: x - r, y: y - r, w: 2 * r, h: 2 * r }) + cross(box, tag) > 0,
      )
      expect(over.map(({ id }) => id)).toEqual([])
    })
    it('камни стоят там же, где у прототипа', () => {
      const place = ({ id, x, y }: { id: string; x: number; y: number }) => [id, x, y]
      expect(now.stops.map(place)).toEqual(lay(sample, oldTail).stops.map(place))
    })
  },
)
