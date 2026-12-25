import { lessons, sourceSteps } from '@tropa/content'
import { coordsOf } from '@tropa/go'
import { expect, test } from 'vitest'
import { crop } from './crop.ts'

test('в кадре каждого шага видны все камни и решение, и он не выходит за доску', () => {
  for (const lesson of lessons)
    for (const step of sourceSteps(lesson)) {
      const { position } = step
      // У задачи видно и место, где пойдёт решение.
      const moves = step.kind === 'solve' ? step.line : position.moves
      const { size, x0, y0, x1, y1 } = crop({ ...position, moves })
      expect(Math.min(x0, y0), lesson.id).toBeGreaterThanOrEqual(0)
      expect(Math.max(x1, y1), lesson.id).toBeLessThan(size)
      const points = [...position.black, ...position.white, ...moves.map((move) => move.slice(1))]
      const hidden = points
        .filter((point) => point !== '--')
        .filter((point) => {
          const [x, y] = coordsOf(point)
          return x < x0 || x > x1 || y < y0 || y > y1
        })
      expect(hidden, lesson.id).toEqual([])
    }
})
