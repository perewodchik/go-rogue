// Крупные сцены встают в свободные чаши дуг. Сначала по одной на холм, оставшиеся вторыми на самые длинные.
import { type Box, cross, grow } from '../layout/geometry.ts'
import { place, round } from './drawings/brush.ts'
import type { LargeScene } from './drawings/large-scene.ts'
import { type Crest, type Ground, roomAround } from './ground.ts'

const SHRINK = [1, 0.86, 0.74]
/** Из скольких следующих сцен выбирать. */
const CHOICE = 5

interface Spot {
  score: number
  scene: LargeScene
  x: number
  y: number
  box: Box
  shrink: number
  side: number
}
export function placeLargeScenes(crests: Crest[], ground: Ground): void {
  const { layout, look } = ground
  const { phone, width } = layout.frame
  const scale = phone ? 0.5 : width < 900 ? 0.8 : 1
  const waiting = [...look.large]
  let lastSide = 0
  for (const i of orderOf(crests, layout.low, phone)) {
    const crest = crests[i]!
    lastSide = crest.side || lastSide
    if (!waiting.length) continue
    const low = (crests[i + 1]?.y ?? layout.low - 30) - 8
    const best = findSpot({ crest, index: i, low, scale, lastSide, waiting }, ground)
    if (!best) continue
    lastSide = crest.side = best.side
    waiting.splice(waiting.indexOf(best.scene), 1)
    const box = grow(best.box, 26)
    ground.busy.push(box)
    ground.scenes.push(box)
    const size = round(scale * best.shrink * 100) / 100
    ground.standing.push({ y: best.y, art: place(best.x, best.y, size, best.scene.draw()) })
  }
}
function orderOf(crests: Crest[], low: number, phone: boolean): number[] {
  const long = crests
    .map((crest, i) => ({ i, kind: crest.kind, length: (crests[i + 1]?.y ?? low) - crest.y }))
    .filter(({ kind, length }) => kind !== 'last' && length > 150)
  const second = phone ? [] : long.filter(({ length }) => length > 480).sort((a, b) => b.length - a.length)
  return [...long, ...second].map(({ i }) => i)
}

interface Search {
  crest: Crest
  index: number
  low: number
  scale: number
  lastSide: number
  waiting: LargeScene[]
}
function findSpot(search: Search, ground: Ground): Spot | null {
  const { crest, index, low } = search
  const { busy, wings } = ground
  const walls = [...busy, ...wings.filter((wing) => wing.crest !== index)].filter(
    ({ y, h }) => y < low + 90 && y + h > crest.y - 200,
  )
  const own = wings.filter((wing) => wing.crest === index)
  for (const shrink of SHRINK) {
    let best: Spot | null = null
    for (const scene of search.waiting.slice(0, CHOICE))
      best = bestFor(scene, shrink, { ...search, walls, own }, ground, best)
    if (best) return best
  }
  return null
}
function bestFor(
  scene: LargeScene,
  shrink: number,
  { crest, low, scale, lastSide, waiting, walls, own }: Search & { walls: Box[]; own: Box[] },
  { left, right, layout }: Ground,
  found: Spot | null,
): Spot | null {
  const half = layout.frame.width / 2
  const w = scene.w * scale * shrink
  const h = scene.h * scale * shrink
  // Не ставим крупные декорации под правую липкую карточку «Следующий шаг» и в боковое поле.
  const minX = (layout.frame.left > 0 ? -half : left) + w / 2 + 10
  const maxX = (layout.frame.right > 0 ? half : right) - w / 2 - 10
  let best = found
  // Под рисунком места сцена не заходит на него верхом.
  const top = crest.kind === 'first' ? h + 12 : Math.max(34, h * 0.5)
  for (let y = crest.y + top; y <= low; y += 24)
    for (let x = minX; x <= maxX; x += 32) {
      const box = { x: x - w / 2, y: y - h, w, h: h + 12 }
      const room = roomAround(box, walls)
      if (room <= 0) continue
      const side = Math.sign(x)
      const hidden = Math.max(0, x + w / 2 - half) + Math.max(0, -half - x + w / 2)
      const score =
        room -
        waiting.indexOf(scene) * 9 -
        (Math.min(w, hidden) / w) * 46 -
        (own.reduce((sum, wing) => sum + cross(wing, box), 0) / (w * h)) * 40 +
        (lastSide && side !== lastSide ? 10 : 0)
      if (!best || score > best.score) best = { score, scene, x, y, box, shrink, side }
    }
  return best
}
