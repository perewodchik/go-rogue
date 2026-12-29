import type { Frame } from './frame.ts'

type Pen = CanvasRenderingContext2D
const COLUMNS = 'ABCDEFGHJKLMNOPQRST'
const square = (near: number, far: number): [number, number][] => {
  const mid = (near + far) / 2
  return [
    [near, near],
    [far, near],
    [mid, mid],
    [near, far],
    [far, far],
  ]
}
const STARS: Record<number, [number, number][]> = {
  9: square(2, 6),
  13: square(3, 9),
  19: [3, 9, 15].flatMap((x) => [3, 9, 15].map((y): [number, number] => [x, y])),
}

/** Линии по целым точкам экрана. У края доски обрываются, у края кадра идут до конца дерева. */
export function drawLines(pen: Pen, frame: Frame, density: number): void {
  const { view, cell, margin } = frame
  const last = view.size - 1
  const thin = Math.max(1, Math.round(cell * 0.02 * density))
  const bold = Math.max(thin + 1, Math.round(cell * 0.036 * density))
  const left = frame.x + margin
  const top = frame.y + margin
  const half = bold / density / 2
  const snap = (at: number, width: number) => Math.round(at * density - width / 2) / density
  /** Начало и длина линии вдоль одной стороны. */
  const reach = (from: number, to: number): [number, number] => {
    const before = from === 0 ? half : margin
    const after = to === last ? half : margin
    return [-before, (to - from) * cell + before + after]
  }
  const [upper, tall] = reach(view.y0, view.y1)
  const [outer, wide] = reach(view.x0, view.x1)
  for (let x = view.x0; x <= view.x1; x++) {
    const width = x === 0 || x === last ? bold : thin
    pen.fillRect(snap(left + (x - view.x0) * cell, width), top + upper, width / density, tall)
  }
  for (let y = view.y0; y <= view.y1; y++) {
    const width = y === 0 || y === last ? bold : thin
    pen.fillRect(left + outer, snap(top + (y - view.y0) * cell, width), wide, width / density)
  }
  for (const [x, y] of STARS[view.size] ?? []) {
    if (x < view.x0 || x > view.x1 || y < view.y0 || y > view.y1) continue
    pen.beginPath()
    pen.arc(left + (x - view.x0) * cell, top + (y - view.y0) * cell, Math.max(2.2, cell * 0.07), 0, 7)
    pen.fill()
  }
}

/** У обрезанной стороны линии уходят под буквы: подписываем там, только если настоящего края напротив нет. */
export function drawCoords(pen: Pen, frame: Frame): void {
  const { view, cell, margin } = frame
  pen.font = `700 ${Math.max(10, Math.min(15, cell * 0.27))}px "M PLUS Rounded 1c", sans-serif`
  pen.textAlign = 'center'
  pen.textBaseline = 'middle'
  pen.globalAlpha = 0.72
  const inset = cell * 0.3
  const last = view.size - 1
  const isShown = (isCut: boolean, isOtherCut: boolean) => !isCut || isOtherCut
  const [left, right, top, bottom] = [view.x0 > 0, view.x1 < last, view.y0 > 0, view.y1 < last]
  for (let x = view.x0; x <= view.x1; x++) {
    const at = frame.x + margin + (x - view.x0) * cell
    if (isShown(top, bottom)) pen.fillText(COLUMNS[x]!, at, frame.y + inset)
    if (isShown(bottom, top)) pen.fillText(COLUMNS[x]!, at, frame.y + frame.height - inset)
  }
  for (let y = view.y0; y <= view.y1; y++) {
    const at = frame.y + margin + (y - view.y0) * cell
    if (isShown(left, right)) pen.fillText(String(view.size - y), frame.x + inset, at)
    if (isShown(right, left)) pen.fillText(String(view.size - y), frame.x + frame.width - inset, at)
  }
  pen.globalAlpha = 1
}
