// Конец дороги у всех районов одинаковый: последний камень слева над воротами, дорога огибает их снизу,
// справа у подножия показатель главы, над крышей табличка следующего района.
import { describe, expect, it } from 'vitest'
import { lay, named } from '../trail.samples.ts'
import type { Frame } from './frame.ts'
import { cross } from './geometry.ts'
import { gateObstacle, signObstacle } from './tail.ts'

/** Камень босса и показатель главы от подножия ворот: у телефона, узкого и широкого окна. */
const PLACES = {
  phone: [-88, -495, 161, -28],
  narrow: [-248, -479, 203, -34],
  wide: [-276, -514, 227, -38],
}
const placeOf = ({ phone, width }: Frame) => PLACES[phone ? 'phone' : width < 900 ? 'narrow' : 'wide']

describe.each(named)('%s', (_, sample) => {
  const now = lay(sample)
  const { gate, road, frame, sizes, low } = now
  const [door, sign] = [gateObstacle(gate), signObstacle(gate)]
  it('камень босса, ворота и показатель стоят друг к другу так же, как у остальных районов', () => {
    const last = now.stops.at(-1)!
    const place = [last.x - gate.x, last.y - gate.y, now.badge.x - gate.x, now.badge.y - gate.y]
    // Нечётная ширина окна даёт половину пикселя.
    place.forEach((at, i) => expect(Math.abs(at - placeOf(frame)[i]!)).toBeLessThanOrEqual(1))
  })
  it('показатель у подножия ворот не накрывает дорогу и не уходит за край', () => {
    const { x, y, r } = now.badge
    const away = Math.min(...road.map((point) => Math.hypot(point.x - x, point.y - y)))
    expect(away).toBeGreaterThan(r + sizes.road / 2)
    expect(x + r).toBeLessThanOrEqual(frame.width / 2)
  })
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
})
