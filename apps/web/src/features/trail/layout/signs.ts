import type { Frame, Sizes } from './frame.ts'
import { clamp, type RoadPoint, walk } from './geometry.ts'
import { halfOf } from './arcs.ts'
import { measureLabel, type Ruler } from './ruler.ts'
import type { Obstacle, PlacedStop, Sign } from './types.ts'

/** Перекладина и столбы шире ткани, и до края телефона остаётся поле. */
const PHONE_EDGE = 13 + 10

/** Вывески разделов висят поперёк дороги между шагами. На рынке под ними ещё край тротуара. */
export function laySigns(
  stops: PlacedStop[],
  road: RoadPoint[],
  { frame, sizes, kerb, ruler }: { frame: Frame; sizes: Sizes; kerb: boolean; ruler: Ruler },
): { signs: Sign[]; obstacles: Obstacle[] } {
  const { phone } = frame
  const half = halfOf(frame)
  const signs: Sign[] = []
  const obstacles: Obstacle[] = []
  for (const stop of stops) {
    if (!stop.sign) continue
    const label = measureLabel(ruler, stop.sign, phone ? 16 : 18, 400)
    const w = Math.max(label.w + (phone ? 24 : 56), sizes.road + 44)
    const before = stops[stop.index - 1]
    const at = walk(road, before ? (before.l + before.r + stop.l - stop.r) / 2 : stop.l - stop.r - 60)
    const reach = half - w / 2 - (phone ? PHONE_EDGE : 0)
    const x = clamp(at.x, -reach, reach)
    signs.push({ title: stop.sign, x: Math.round(x), y: Math.round(at.y - 10), w })
    obstacles.push({ x: x - w / 2 - 12, y: at.y - 48, w: w + 24, h: 96 })
    if (kerb) obstacles.push({ x: -half, y: at.y + (phone ? 16 : 26), w: 2 * half, h: 14, line: true })
  }
  return { signs, obstacles }
}
