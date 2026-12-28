// Чья земля: квадратики на пунктах или, когда считают, закрашенные куски с числами.
import { type Color, coordsOf, type Point, pointAt } from '@tropa/go'
import type { BoardLook } from '../looks/boards.ts'
import { type Frame, isShown, spotOf } from './frame.ts'
import { type Pen, roundRect } from './plank.ts'

export interface Territory extends Record<Color, readonly Point[]> {
  /** Сколько пунктов в каждом куске и где поставить число. С ними земля закрашена сплошь. */
  sums?: readonly { point: Point; color: Color; count: number }[]
}
interface LandLayer {
  frame: Frame
  density: number
  board: BoardLook
  stones: ReadonlyMap<Point, Color>
}
const INK = { B: '#20243a', W: '#fffdf6' }

export function drawLand(pen: Pen, layer: LandLayer, land: Territory): void {
  if (land.sums) return fillLand(pen, layer.frame, land)
  const { frame, density, board, stones } = layer
  const size = frame.cell * 0.3
  for (const color of ['B', 'W'] as const)
    for (const point of land[color]) {
      if (!isShown(frame, point) || stones.has(point)) continue
      const { x, y } = spotOf(frame, point)
      pen.save()
      pen.shadowColor = `rgba(${board.shade},.35)`
      pen.shadowBlur = frame.cell * 0.06 * density
      pen.shadowOffsetY = frame.cell * 0.03 * density
      pen.fillStyle = INK[color]
      roundRect(pen, x - size / 2, y - size / 2, size, size, size * 0.3)
      pen.fill()
      pen.restore()
    }
}

/** Клетки вокруг пунктов сливаются в одно пятно с мягкими углами, поэтому кусок виден целиком. */
function fillLand(pen: Pen, frame: Frame, land: Territory): void {
  for (const color of ['B', 'W'] as const) {
    pen.fillStyle = color === 'B' ? 'rgba(32,36,58,.42)' : 'rgba(255,253,246,.62)'
    const own = new Set(land[color])
    // Один контур на цвет: на стыках клеток не остаётся полос.
    pen.beginPath()
    for (const point of own) if (isShown(frame, point)) addCell(pen, frame, own, point)
    pen.fill()
  }
}

/** Углы клетки по часовой стрелке от левого верхнего. */
const CORNERS = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
] as const

/** Клетка пятна: внешний угол скруглён, а во внутреннем углу пятно затекает в соседнюю клетку. */
function addCell(pen: Pen, frame: Frame, own: ReadonlySet<Point>, point: Point): void {
  const { cell } = frame
  const { x, y } = spotOf(frame, point)
  const [column, row] = coordsOf(point)
  const has = (dx: number, dy: number) => own.has(pointAt(column + dx, row + dy))
  const radius = cell * 0.42
  const isOuter = CORNERS.map(([dx, dy]) => !has(dx, 0) && !has(0, dy))
  pen.roundRect(
    x - cell / 2,
    y - cell / 2,
    cell,
    cell,
    isOuter.map((outer) => (outer ? radius : 0)),
  )
  for (const [dx, dy] of CORNERS) {
    if (!has(dx, 0) || !has(0, dy) || has(dx, dy)) continue
    const [cx, cy] = [x + (dx * cell) / 2, y + (dy * cell) / 2]
    const [across, down] = [[cx + dx * radius, cy] as const, [cx, cy + dy * radius] as const]
    // Обходим в ту же сторону, что и клетки: иначе на стыке осталась бы щель.
    const [from, to] = dx * dy > 0 ? [across, down] : [down, across]
    pen.moveTo(cx, cy)
    pen.lineTo(...from)
    pen.quadraticCurveTo(cx, cy, ...to)
    pen.closePath()
  }
}

/** Число на куске. Табличка квадратная, с камнем её не спутать. */
export function drawSums(pen: Pen, frame: Frame, sums: NonNullable<Territory['sums']>): void {
  const size = frame.cell * 0.74
  for (const { point, color, count } of sums) {
    if (!isShown(frame, point)) continue
    const { x, y } = spotOf(frame, point)
    pen.fillStyle = INK[color]
    roundRect(pen, x - size / 2, y - size / 2, size, size, size * 0.28)
    pen.fill()
    pen.fillStyle = INK[color === 'B' ? 'W' : 'B']
    pen.font = `800 ${size * (count > 99 ? 0.44 : 0.62)}px "M PLUS Rounded 1c", sans-serif`
    pen.textAlign = 'center'
    pen.textBaseline = 'middle'
    pen.fillText(String(count), x, y + size * 0.04)
  }
}
