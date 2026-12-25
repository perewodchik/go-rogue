// Конец дороги: ворота стоят посередине страницы, дорога входит в них петлёй снизу,
// над крышей табличка следующего района.
import { describe, expect, it } from 'vitest'
import { districts } from '@tropa/content'
import { readGolden } from '../../../../../../tests/support/golden.ts'
import { lay, oldTail, type Sample } from '../trail.samples.ts'
import { cross } from './geometry.ts'
import { gateObstacle, signObstacle } from './tail.ts'

const last = districts.at(-1)!.id
const samples = readGolden<Sample[]>('trail-ru').filter(({ id }) => id !== last)

describe.each(samples.map((sample) => [`${sample.id} ${sample.width}`, sample] as const))(
  '%s',
  (_, sample) => {
    const now = lay(sample)
    const { gate, road, frame, sizes, low } = now
    const [door, sign] = [gateObstacle(gate), signObstacle(gate)]
    it('ворота посередине страницы, сколько бы колонок ни стояло по бокам', () => {
      expect(frame.center + gate.x).toBeCloseTo(frame.page / 2, 5)
    })
    it('табличка стоит на крыше и помещается на странице', () => {
      expect(sign.y + sign.h).toBeCloseTo(door.y, 5)
      expect(sign.w).toBeLessThanOrEqual(frame.page)
    })
    it('дорога огибает ворота снизу, входит в них и не уходит за край', () => {
      const end = road.at(-1)!
      expect(end).toMatchObject({ x: gate.x, y: gate.y - 8 })
      const tail = road.filter(({ l }) => l > (now.stops.at(-1)?.l ?? Infinity))
      expect(Math.max(...road.map(({ y }) => y))).toBeGreaterThan(gate.y + (frame.phone ? 36 : 60))
      expect(low).toBeGreaterThan(gate.y + 60)
      for (const { x } of tail) expect(Math.abs(x) + sizes.road / 2).toBeLessThanOrEqual(frame.width / 2)
    })
    // На телефоне дорога идёт вплотную к воротам, и табличка заходит на неё краем.
    it.runIf(!frame.phone)('дорога не прячется под табличку', () => {
      const under = road.filter(
        ({ x, y }) =>
          Math.abs(x - gate.x) < (sign.w + sizes.road) / 2 - 24 && y > sign.y && y < sign.y + sign.h,
      )
      expect(under).toEqual([])
    })
    it('ворота и табличка не накрывают камни и подписи', () => {
      const over = now.stops.filter(({ x, y, r, tag }) =>
        [door, sign].some(
          (box) => cross(box, { x: x - r, y: y - r, w: 2 * r, h: 2 * r }) + cross(box, tag) > 0,
        ),
      )
      expect(over.map(({ id }) => id)).toEqual([])
    })
    it('дощечки веток целиком на странице', () => {
      for (const { board } of now.branches)
        expect(Math.abs(board.x) + board.w / 2, board.title).toBeLessThanOrEqual(frame.width / 2)
    })
    it('новый конец дороги не сдвинул камни', () => {
      const place = ({ id, x, y }: { id: string; x: number; y: number }) => [id, x, y]
      expect(now.stops.map(place)).toEqual(lay(sample, oldTail).stops.map(place))
    })
  },
)
