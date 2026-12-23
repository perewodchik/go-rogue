// Камни форы: два по диагонали, четыре угла, потом середины сторон и центр.
// Фора 1 это первый ход без коми, камней на доске нет.
import { pointAt } from './point.ts'
import type { Point } from './types.ts'

export const maxHandicap = (size: number): number => (size < 13 ? 5 : 9)

export function handicapPoints(size: number, count: number): Point[] {
  if (count < 2) return []
  const near = size < 13 ? 2 : 3
  const far = size - 1 - near
  const middle = (size - 1) / 2
  const all = [
    pointAt(far, near),
    pointAt(near, far),
    pointAt(far, far),
    pointAt(near, near),
    pointAt(near, middle),
    pointAt(far, middle),
    pointAt(middle, near),
    pointAt(middle, far),
  ]
  const stones = Math.min(count, maxHandicap(size))
  const odd = stones > 4 && stones % 2 === 1
  return odd ? [...all.slice(0, stones - 1), pointAt(middle, middle)] : all.slice(0, stones)
}
