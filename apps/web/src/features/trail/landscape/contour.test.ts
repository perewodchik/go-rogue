import { expect, it } from 'vitest'
import { melt, outline, strip } from './contour.ts'

const bar = (y: number) =>
  strip([
    { x: 0, y, half: 20 },
    { x: 100, y, half: 20 },
  ])
const frame = { x: -60, y: -60, w: 220, h: 260 }
const loops = (path: string) => path.split('Z').length - 1

it('контур замкнут и у отдельных фигур свой', () => {
  expect(loops(outline(bar(0), frame))).toBe(1)
  expect(loops(outline(melt(bar(0), bar(120), 10), frame))).toBe(2)
})
it('близкие фигуры сливаются в одну', () => {
  expect(loops(outline(melt(bar(0), bar(45), 60), frame))).toBe(1)
})
it('далеко от стыка фигура не меняется', () => {
  const both = melt(bar(0), bar(120), 30)
  expect(both(50, -20)).toBeCloseTo(bar(0)(50, -20))
  expect(both(50, 130)).toBeCloseTo(bar(120)(50, 130))
})
