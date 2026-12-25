import { expect, test } from 'vitest'
import { BELOW, bendAt, moved, partFor, WEDGES, wedgeShape } from './bend.ts'

const TALL = 1.32
const parts = Array.from({ length: 41 }, (_, i) => i / 40)
const areaOf = (shape: (readonly [number, number])[]) =>
  Math.abs(shape.reduce((sum, [x, y], i) => sum + x * shape.at(i - 1)![1] - shape.at(i - 1)![0] * y, 0)) / 2

test('клинья покрывают страницу целиком и не заходят друг на друга', () => {
  const all = Array.from({ length: WEDGES }, (_, i) => areaOf(wedgeShape(i, TALL)))
  expect(all.reduce((sum, area) => sum + area)).toBeCloseTo(TALL)
})
test('в начале и в конце лист лежит ровно', () => {
  expect(bendAt(0, TALL)).toMatchObject({ corner: expect.closeTo(1), top: 0 })
  expect(bendAt(1, TALL).corner).toBeCloseTo(-1)
  expect(bendAt(1, TALL).top).toBeCloseTo(0)
})
test('первым отходит нижний угол, а у сгиба и сверху страница ещё лежит', () => {
  const { wedges, top } = bendAt(0.25, TALL)
  expect(top).toBeGreaterThan(0.05)
  const height = (i: number, x: number, y: number) => moved(wedges[i]!.turn, [x, y, 0])[2]
  expect(height(WEDGES - 1, 1, -TALL * BELOW)).toBeCloseTo(top)
  expect(height(0, 0.1, -TALL)).toBeCloseTo(0)
  expect(height(Math.floor(WEDGES / 3), 1, -TALL * (1 + BELOW))).toBeCloseTo(0)
})
test('угол всё время идёт в одну сторону, и лист не проваливается сквозь стол', () => {
  const bends = parts.map((part) => bendAt(part, TALL))
  bends.slice(1).forEach(({ corner }, i) => expect(corner).toBeLessThanOrEqual(bends[i]!.corner + 1e-9))
  for (const { wedges } of bends)
    wedges.forEach(({ turn }, i) => {
      for (const [x, y] of wedgeShape(i, TALL))
        expect(moved(turn, [x, y, 0])[2]).toBeGreaterThanOrEqual(-1e-9)
    })
})
test('угол листа стоит под мышью', () => {
  for (const at of [0.9, 0.3, 0, -0.5, -0.9])
    expect(bendAt(partFor(at, TALL), TALL).corner).toBeCloseTo(at, 3)
  expect([partFor(1, TALL), partFor(-1, TALL)]).toEqual([0, 1])
})
