// Гребни холмов: под каждой вывеской раздела и посередине длинных перегонов.
import { type Box, cross, grow, type Point } from '../layout/geometry.ts'
import type { RoadLayout } from '../layout/types.ts'
import type { Crest, Ground } from './ground.ts'

type Bare = Omit<Crest, 'lineY'>

export function crestsOf(ground: Ground): Crest[] {
  const { layout, terrain, stage } = ground
  const height = 26 * Math.max(terrain.wave, 0.12)
  return placesOf(ground).map((crest, i) => {
    const s = i * 1.9 + stage
    return {
      ...crest,
      lineY:
        crest.kind === 'first'
          ? () => 0
          : (x) =>
              crest.y +
              height * (Math.sin((x - crest.x) * 0.0036 + s) - Math.sin(s)) +
              height * 0.4 * (Math.sin((x - crest.x) * 0.0088 + s * 2) - Math.sin(s * 2)),
    }
  })

  function placesOf({ terrain: { kerb }, left }: Ground): Bare[] {
    const { signs, low, frame, gate, vista } = layout
    const main = signs.map(({ x, y }): Bare => ({ x, y: y + (frame.phone ? 34 : 44), kind: 'section' }))
    const crests: Bare[] = [{ x: vista.x, y: 0, kind: 'first' }, ...main.filter(({ y }) => y > 120)]
    const far = frame.phone ? 620 : 760
    const all = crests.flatMap((crest, i) => {
      const until = crests[i + 1]?.y ?? low - 330
      const count = Math.max(0, Math.floor((until - crest.y) / far))
      const between = Array.from({ length: count }, (_, j): Bare => {
        const y0 = crest.y + ((until - crest.y) * (j + 1)) / (count + 1)
        const y = kerb ? clearLine(y0, labelsOf(layout), { left, page: frame.page }) : y0
        return { x: roadAt(layout, y).x, y, kind: 'middle' }
      })
      return [crest, ...between]
    })
    if (!all.some(({ y }) => y > gate.y - 420 && y < gate.y))
      all.push({ x: gate.x, y: gate.y - 116 * gate.scale, kind: 'last' })
    return all
  }
}

const roadAt = ({ road }: RoadLayout, y: number): Point =>
  road.reduce((best, point) => (Math.abs(point.y - y) < Math.abs(best.y - y) ? point : best))

const labelsOf = ({ stops, branches }: RoadLayout): Box[] => [
  ...stops.map(({ tag }) => grow(tag, 6)),
  ...branches.map(({ x, y, wide }) => ({ x: x - wide / 2, y: y - 40, w: wide, h: 100 })),
]
/** Край тротуара рядом с нужной высотой, который не режет подписи. */
function clearLine(y0: number, labels: Box[], { left, page }: { left: number; page: number }): number {
  const tries = Array.from({ length: 19 }, (_, m) => {
    const shift = (m % 2 ? 1 : -1) * Math.ceil(m / 2) * 12
    const line = { x: left, y: y0 + shift - 10, w: page, h: 22 }
    return {
      y: y0 + shift,
      cost: Math.abs(shift) * 14 + labels.reduce((sum, box) => sum + cross(box, line), 0),
    }
  })
  return tries.sort((a, b) => a.cost - b.cost)[0]!.y
}
