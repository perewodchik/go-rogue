// Верхний холст: территория, тени, камни, метки, летящие камни. Порядок важен.
import type { Color, Point } from '@tropa/go'
import type { BoardLook } from '../looks/boards.ts'
import type { StoneLook } from '../looks/stones.ts'
import { drawShadow } from '../matter/shadow.ts'
import { stoneTexture } from '../matter/stone.ts'
import { type Frame, isShown, scatter, spotOf } from './frame.ts'
import { type Accent, drawLast, drawMark, type Mark, type MarkScene } from './marks.ts'
import { arrange, type Placed, type Running } from './motion.ts'
import { type Pen, roundRect } from './plank.ts'

export type Territory = Record<Color, readonly Point[]>

export interface TopLayer {
  frame: Frame
  density: number
  board: BoardLook
  looks: StoneLook
  colors: Accent
  stones: Map<Point, Color>
  running: Running[]
  marks: Mark[]
  land: Territory | null
  hint: { point: Point; color: Color } | null
  last: Point | null
  now: number
}

export function drawTop(pen: Pen, layer: TopLayer): void {
  const { frame, board, stones, running, now, last, marks } = layer
  const tint = board.shade
  if (layer.land) drawLand(pen, layer, layer.land)
  const { resting, flying } = arrange(frame, stones, running, now)
  const hint = hintStone(layer)
  if (hint) drawShadow(pen, { ...hint.at, lift: hint.lift, tint, alpha: 0.7 })
  for (const { at } of resting) drawShadow(pen, { ...at, tint })
  for (const stone of resting) drawStone(pen, layer, stone)
  if (hint) drawStone(pen, layer, hint, 0)

  const landed = (point: Point) =>
    !running.some((run) => run.kind === 'in' && run.point === point && now - run.start < run.ms)
  const scene: MarkScene = {
    pen,
    frame,
    board,
    colors: layer.colors,
    placeOf: (point) => resting.find((stone) => stone.point === point)?.at ?? spotOf(frame, point),
    colorAt: (point) => stones.get(point),
    stoneAt: (point) => (landed(point) ? stones.get(point) : undefined),
  }
  const covered = marks.some((mark) => mark.point === last)
  if (last && isShown(frame, last) && scene.stoneAt(last) && !covered) drawLast(scene, last)
  for (const mark of marks) if (isShown(frame, mark.point)) drawMark(scene, mark)

  for (const { at, lift, alpha } of flying) drawShadow(pen, { ...at, lift, tint, alpha })
  for (const stone of flying) drawStone(pen, layer, stone)
}

/** Камень под указателем висит ровно над пунктом: метка пункта остаётся в его середине. */
function hintStone({ frame, stones, hint }: TopLayer): Placed | null {
  if (!hint || stones.has(hint.point) || !isShown(frame, hint.point)) return null
  return { ...hint, at: spotOf(frame, hint.point), lift: 0.22, alpha: 0.72 }
}

/** rise: насколько поднятый камень сдвинут вверх. */
function drawStone(pen: Pen, layer: TopLayer, { at, point, color, lift, alpha }: Placed, rise = 0.4): void {
  const variant = Math.floor(scatter(point, 2) * 6)
  const radius = Math.round(at.r * layer.density)
  const stone = stoneTexture(layer.looks, color, radius, variant, layer.board.face)
  const size = (stone.width / layer.density) * (1 + lift * 0.16)
  pen.globalAlpha = alpha
  pen.drawImage(stone, at.x - size / 2, at.y - size / 2 - lift * at.r * rise, size, size)
  pen.globalAlpha = 1
}

function drawLand(pen: Pen, { frame, density, board, stones }: TopLayer, land: Territory): void {
  const size = frame.cell * 0.3
  for (const color of ['B', 'W'] as const)
    for (const point of land[color]) {
      if (!isShown(frame, point) || stones.has(point)) continue
      const { x, y } = spotOf(frame, point)
      pen.save()
      pen.shadowColor = `rgba(${board.shade},.35)`
      pen.shadowBlur = frame.cell * 0.06 * density
      pen.shadowOffsetY = frame.cell * 0.03 * density
      pen.fillStyle = color === 'B' ? '#20243a' : '#fffdf6'
      roundRect(pen, x - size / 2, y - size / 2, size, size, size * 0.3)
      pen.fill()
      pen.restore()
    }
}
