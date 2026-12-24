// Конец дороги: дорога входит в ворота петлёй снизу, а карточка «Дальше по дороге» стоит у самой двери.
// На широкой странице они рядом и посередине вдвоём, на телефоне карточка под воротами.
import { describe, expect, it } from 'vitest'
import { districts } from '@tropa/content'
import { readGolden } from '../../../../../../tests/support/golden.ts'
import { lay, oldTail, type Sample } from '../trail.samples.ts'
import { type Box, cross } from './geometry.ts'
import { gateObstacle, TICKET } from './tail.ts'
import type { TicketPlace } from './types.ts'

const last = districts.at(-1)!.id
const samples = readGolden<Sample[]>('trail-ru').filter(({ id }) => id !== last)
const boxOf = ({ x, y, w, isBeside }: TicketPlace): Box => ({
  x: x - w / 2,
  y: isBeside ? y - TICKET / 2 : y,
  w,
  h: TICKET,
})

describe.each(samples.map((sample) => [`${sample.id} ${sample.width}`, sample] as const))(
  '%s',
  (_, sample) => {
    const now = lay(sample)
    const { gate, ticket, road, frame, sizes, low } = now
    const middle = frame.page / 2 - frame.center
    const [door, card] = [gateObstacle(gate), boxOf(ticket)]
    it.runIf(!frame.phone)('карточка рядом с дверью, на одной высоте, и вдвоём они посередине', () => {
      const [left, right] = card.x < door.x ? [card, door] : [door, card]
      const gap = right.x - left.x - left.w
      expect(gap).toBeGreaterThan(30)
      expect(gap).toBeLessThan(75)
      expect(Math.abs(ticket.y - (door.y + door.h / 2))).toBeLessThan(10)
      const pair = (left.x + right.x + right.w) / 2
      // Между колонками места впритык: пара сдвигается, только чтобы не зайти под них.
      const isTight = frame.width < 1200
      expect(Math.abs(pair - middle)).toBeLessThan(isTight ? 205 : 30)
      expect(left.x).toBeGreaterThanOrEqual(-frame.width / 2)
      expect(right.x + right.w).toBeLessThanOrEqual(frame.width / 2)
    })
    it.runIf(frame.phone)('на телефоне ворота посередине, карточка сразу под петлёй', () => {
      expect(gate.x).toBeCloseTo(middle, 5)
      expect(ticket.x).toBeCloseTo(middle, 5)
      expect(ticket.y - low).toBeLessThan(20)
      expect(ticket.y - gate.y).toBeLessThan(175)
    })
    it('дорога огибает ворота снизу, входит в них и не уходит за край', () => {
      const end = road.at(-1)!
      expect(end).toMatchObject({ x: gate.x, y: gate.y - 8 })
      const tail = road.filter(({ l }) => l > (now.stops.at(-1)?.l ?? Infinity))
      expect(Math.max(...road.map(({ y }) => y))).toBeGreaterThan(gate.y + 60)
      expect(low).toBeGreaterThan(gate.y + 60)
      for (const { x } of tail) expect(Math.abs(x) + sizes.road / 2).toBeLessThanOrEqual(frame.width / 2)
    })
    it('дорога не прячется под карточку', () => {
      const under = road.filter(
        ({ x, y }) =>
          x > card.x - sizes.road / 2 &&
          x < card.x + card.w + sizes.road / 2 &&
          y > card.y &&
          y < card.y + card.h,
      )
      expect(under).toEqual([])
    })
    it('ворота и карточка не накрывают камни и подписи', () => {
      const over = now.stops.filter(({ x, y, r, tag }) =>
        [door, card].some(
          (box) => cross(box, { x: x - r, y: y - r, w: 2 * r, h: 2 * r }) + cross(box, tag) > 0,
        ),
      )
      expect(over.map(({ id }) => id)).toEqual([])
    })
    it('камни стоят там же, где у прототипа', () => {
      const place = ({ id, x, y }: { id: string; x: number; y: number }) => [id, x, y]
      expect(now.stops.map(place)).toEqual(lay(sample, oldTail).stops.map(place))
    })
  },
)
