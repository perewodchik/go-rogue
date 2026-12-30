// Поляна ветки: внутрь дуги, где больше места. Остановки у дороги, сценка за ними.
import { halfOf } from './arcs.ts'
import type { Frame, Sizes } from './frame.ts'
import { type Box, clamp, cross, near } from './geometry.ts'
import { type Label, measureLabel, type Ruler } from './ruler.ts'
import type { Obstacle, PlacedBranch, PlacedStop } from './types.ts'

interface Ground {
  frame: Frame
  sizes: Sizes
  ruler: Ruler
  hard: Obstacle[]
  soft: Box[]
}
/** Поляна и всё, что на ней: подпись, ряд камней, сценка. */
interface Glade {
  label: Label
  row: number
  scene: Box
  sceneWidth: number
  wide: number
  up: number
  down: number
}
type BranchStop = PlacedStop & { branch: NonNullable<PlacedStop['branch']> }

export function layBranches(stops: PlacedStop[], ground: Ground): PlacedBranch[] {
  const withBranch = stops.filter((stop): stop is BranchStop => !!stop.branch)
  return withBranch.map((from) => {
    const glade = gladeOf(from, ground)
    const { side, x, y, box } = findPlace(from, glade, ground)
    ground.hard.push(box)
    const placed = furnish(from, glade, { side, x, y }, ground)
    // Дощечку отодвигает от края телефона, и она выходит за свою поляну.
    const { board } = placed
    ground.hard.push({ x: board.x - board.w / 2, y: board.y, w: board.w, h: glade.label.h + 16 })
    return placed
  })
}

function gladeOf({ branch }: BranchStop, { frame: { phone }, sizes, ruler }: Ground): Glade {
  const label = measureLabel(ruler, branch.name, phone ? 14 : 16, phone ? 150 : 210)
  const row = (branch.stops.length - 1) * sizes.branchGap
  const scene = ruler.scene(branch.look)
  const sceneWidth = scene.w * sizes.scene
  const sceneHeight = -scene.y * sizes.scene
  const stones = row + sizes.branch * 2
  return {
    label,
    row,
    scene,
    sceneWidth,
    wide: phone ? Math.max(stones + 24, sceneWidth + 10, label.w + 24) : stones + 52 + sceneWidth,
    up: phone ? sceneHeight + sizes.branch + 8 : Math.max(sceneHeight + 6, 60),
    down: sizes.branch + 20 + label.h + 16,
  }
}

function findPlace(
  from: PlacedStop,
  { wide, up, down, label, row, sceneWidth }: Glade,
  { frame, sizes, hard, soft }: Ground,
) {
  const half = halfOf(frame)
  const inside = -Math.sign(Math.abs(from.x) > 24 ? from.x : from.tx) || 1
  const softNear = near(soft, from.y, 360)
  const hardNear = near(hard, from.y, 360).filter(({ owner, line }) => owner !== from.id && !line)
  let best = { cost: Infinity, side: inside, x: 0, y: 0, box: { x: 0, y: 0, w: 0, h: 0 } }
  for (const side of [inside, -inside])
    for (let away = frame.phone ? 14 : 30; away < 190; away += 16)
      for (let dy = -150; dy <= 170; dy += 10) {
        const x = from.x + side * (from.r + away + wide / 2)
        const box = { x: x - wide / 2, y: from.y + dy - up, w: wide, h: up + down }
        // Дощечка не заходит за край телефона вместе с поляной, поэтому может лечь на камень дороги.
        const reach = half - label.w / 2 - 14
        const board = {
          ...{ x: clamp(x, -reach, reach) - label.w / 2 - 14, y: from.y + dy + sizes.branch + 14 },
          ...{ w: label.w + 28, h: label.h + 16 },
        }
        // На телефоне сценка стоит над камнями: дощечка соседней ветки не ложится на неё.
        const scene = { x: x - sceneWidth / 2, y: box.y, w: sceneWidth, h: up - sizes.branch }
        const cost =
          // Камни ветки видны целиком: по ним попадают пальцем.
          (frame.phone ? Math.max(0, Math.abs(x) + row / 2 + sizes.branch + 4 - half) * 60 : 0) +
          Math.abs(dy) * 0.4 +
          away * 0.5 +
          (side === inside ? 0 : 130) +
          (Math.max(0, -half - box.x) + Math.max(0, box.x + wide - half)) * 6 +
          softNear.reduce((sum, other) => sum + cross(other, box), 0) * 0.012 +
          hardNear.reduce((sum, other) => sum + cross(other, box), 0) * 0.06 +
          (frame.phone
            ? hardNear.reduce((sum, other) => sum + cross(other, board) * 0.4 + cross(other, scene) * 0.3, 0)
            : 0)
        if (cost < best.cost) best = { cost, side, x, y: from.y + dy, box }
      }
  return best
}

function furnish(
  from: BranchStop,
  { label, row, scene, sceneWidth, wide }: Glade,
  { side, x, y }: { side: number; x: number; y: number },
  { frame, sizes }: Ground,
): PlacedBranch {
  const { phone } = frame
  const half = halfOf(frame)
  const edge = x - (side * wide) / 2
  const stops = from.branch.stops.map((_, j) => ({
    x: Math.round(
      phone
        ? x + side * (j * sizes.branchGap - row / 2)
        : edge + side * (sizes.branch + 18 + j * sizes.branchGap),
    ),
    y: Math.round(y),
  }))
  const middle = (stops[0]!.x + stops.at(-1)!.x) / 2
  return {
    branch: from.branch,
    from,
    side,
    stops,
    x,
    y,
    wide,
    near: edge,
    scene: {
      x: (phone ? x : x + side * (wide / 2 - sceneWidth / 2 - 16)) - (scene.x + scene.w / 2) * sizes.scene,
      y: phone ? y - sizes.branch - 6 : y + 8,
    },
    board: {
      title: from.branch.name,
      // Поляна может зайти за край телефона, дощечка с надписью нет.
      x: clamp(
        clamp(middle, x - wide / 2 + label.w / 2 + 16, x + wide / 2 - label.w / 2 - 16),
        label.w / 2 + 14 - half,
        half - label.w / 2 - 14,
      ),
      y: Math.round(y + sizes.branch + 14),
      w: label.w + 28,
    },
  }
}
