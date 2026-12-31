// Замечания 16 и 17: дорога под рисунком начинается там же, где кончилась на нём, и плавно становится нашей.
import { districts } from '@tropa/content'
import { describe, expect, it } from 'vitest'
import { frameOf, vistaOf } from '../layout/frame.ts'
import type { Point } from '../layout/geometry.ts'
import { terrains } from '../terrain.ts'
import { joinEdge, mouthReach } from './mouth.ts'

const WIDTHS = [1920, 1440, 1024, 820, 390, 320]
const straight = (x: number): Point[] => Array.from({ length: 80 }, (_, i) => ({ x, y: i * 8 }))
const cases = districts.flatMap(({ id }) =>
  WIDTHS.map((width) => [id, width, vistaOf(frameOf(width), terrains[id])] as const),
)

// Ровный срез выдаёт стык: у края рисунка не должно быть ни луж, ни крыльца, ни ящиков.
// Широкая дорога на рисунке долго сужалась бы под ним: выходит длинный кривой кусок.
it('дорога на рисунке почти такая же узкая, как наша', () => {
  for (const { id } of districts) {
    const { left, right } = terrains[id].mouth
    expect(right - left, id).toBeLessThan(0.1)
  }
})

describe.each(cases)('%s %i', (_, width, vista) => {
  const { mouth } = vista
  const reach = mouthReach(vista)
  const edges = [joinEdge(straight(-48), mouth, 0, reach), joinEdge(straight(48), mouth, 1, reach)] as const

  it('сверху края совпадают с рисунком, снизу с дорогой', () => {
    const top = edges.map((edge) => edge.find(({ y }) => y === 0)!.x)
    expect(top[0]).toBeCloseTo(mouth.left, 0)
    expect(top[1]).toBeCloseTo(mouth.right, 0)
    expect(edges.map((edge) => edge.at(-1)!.x)).toEqual([-48, 48])
  })
  // Самый крутой поворот у салона: плавная дуга, между соседними точками до 32 градусов.
  it('края не ломаются углом и не перекрещиваются', () => {
    for (const edge of edges) {
      const turns = edge.slice(2, -1).map((point, i) => {
        const [a, c] = [edge[i + 1]!, edge[i + 3]!]
        const angle = (from: Point, to: Point) => Math.atan2(to.x - from.x, to.y - from.y)
        return Math.abs(angle(a, point) - angle(point, c))
      })
      expect(Math.max(...turns), `ширина ${width}`).toBeLessThan(0.6)
    }
    const gap = Math.min(...edges[1].map(({ x }, i) => x - edges[0][i]!.x))
    // У салона на телефоне дорога рисунка сама уже нашей, но ещё уже она становиться не должна.
    expect(gap).toBeGreaterThan(Math.min(96, mouth.right - mouth.left) * 0.9)
  })
  it('дорога не раздувается пузырём под рисунком', () => {
    const wide = edges[1].map(({ x }, i) => x - edges[0][i]!.x)
    expect(Math.max(...wide)).toBeLessThan(Math.max(96, mouth.right - mouth.left) * 1.25 + 4)
  })
})
