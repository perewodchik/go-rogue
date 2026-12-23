import type { Terrain } from '../terrain.ts'
import type { Frame, Sizes } from './frame.ts'
import { type RoadPoint, walk } from './geometry.ts'
import type { Obstacle, PlacedStop, Stream } from './types.ts'

/** Вода пересекает страницу там, где у дороги длинный перегон. */
export function layStream(
  [before, after]: [PlacedStop, PlacedStop],
  road: RoadPoint[],
  { frame, sizes, kind }: { frame: Frame; sizes: Sizes; kind: NonNullable<Terrain['river']>['kind'] },
): { stream: Stream; obstacles: Obstacle[] } {
  const { phone } = frame
  const at = walk(road, (before.l + before.r + after.l - after.r) / 2)
  const tilt = -Math.sign(at.tx || 1) * (phone ? 0.1 : 0.16)
  const lineY = (x: number) =>
    at.y + (x - at.x) * tilt + (kind === 'canal' ? 0 : Math.sin((x - at.x) * 0.008) * 22)
  const wide = phone ? 54 : 84
  const along = wide / Math.max(0.45, Math.abs(at.ty)) / 2 + 16
  const w = Math.abs(at.tx) * along + sizes.road / 2 + 14
  const h = Math.abs(at.ty) * along + 34
  const obstacles: Obstacle[] = [{ x: at.x - w, y: at.y - h - 10, w: 2 * w, h: 2 * h + 10 }]
  for (let x = -frame.center; x < frame.page - frame.center; x += 40)
    if (Math.abs(x - at.x) > 90) obstacles.push({ x: x - 20, y: lineY(x) - wide / 2 - 4, w: 40, h: wide + 8 })
  return { stream: { ...at, wide, lineY }, obstacles }
}
