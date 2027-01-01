// Из найденной позиции делает задание: цена, сэнтэ, выбор или доигрывание. Не годится: null.
import { Board, BLACK, type Color, coordsOf, otherColor, type Point, type Side, WHITE } from '../../packages/go/src/index.ts'
import { gtpOf } from '../../packages/engine/check/katago.ts'
import { gridOf, pointOn } from './areas.ts'
import { formOf, outcome, priceOf } from './games.ts'
import { landOf } from './check.ts'
import type { Found } from './find.ts'
import { Table, treeOf } from './tree.ts'

export type Ask = 'choose' | 'price' | 'sente' | 'play'
const SIZE = 9
const COLD = 0.3
export const name = (point: Point | '' | null) => (point ? gtpOf(point, SIZE) : '-')
export const names = (points: readonly (Point | null)[]) => points.map(name).join(' ')
const sideOf = (color: Color): Side => (color === 'B' ? BLACK : WHITE)

/** Лучшая игра, пока есть о чём играть. isAll: вместе с ничьими пунктами, до самого конца. */
export function lineOf(found: Found, first: Color, isAll = false): (Point | null)[] {
  const table = new Table(found, found.places, 1)
  const line: (Point | null)[] = []
  let color = first
  let last = -1
  while (line.length < 40 && (isAll || !table.isOver)) {
    const options = table.options(sideOf(color))
    const top = Math.max(options[0]?.value ?? -Infinity, table.skip(sideOf(color)))
    const fine = options.filter(({ value }) => value === top)
    const hot = fine.filter(({ area }) => priceOf(table.areas[area]!.game).heat >= COLD)
    const pick = hot.find(({ area }) => area === last) ?? hot[0] ?? (isAll ? fine[0] : undefined)
    if (pick) {
      table.areas[pick.area]!.advance(pick.point, sideOf(color))
      last = pick.area
    }
    line.push(pick ? table.nameOf(pick.point) : null)
    if (!pick && line.at(-2) === null) break
    color = otherColor(color)
  }
  while (line.at(-1) === null) line.pop()
  return line
}

/** Доигрывает до конца и считает заново обычным счётом игры: территория и пленники. */
export function recount(found: Found, first: Color): number {
  const board = Board.from({ size: SIZE, black: [...found.black], white: [...found.white] })
  let [color, lead] = [first, 0]
  for (const point of lineOf(found, first, true)) {
    if (point) {
      const played = board.play({ color, point })
      // Ход отбивает ко: на такой доске порядок решают угрозы, а их здесь не считаем.
      if (!played.ok) return NaN
      lead += played.captured.length * (color === 'B' ? 1 : -1)
    }
    color = otherColor(color)
  }
  const own = new Set<Point>()
  const all = Array.from({ length: SIZE * SIZE }, (_, i) => String.fromCharCode(97 + (i % SIZE), 97 + Math.floor(i / SIZE)) as Point)
  for (const start of all) {
    if (board.at(start) || own.has(start)) continue
    const region = [start]
    own.add(start)
    const touches = new Set<Color>()
    for (let k = 0; k < region.length; k++) {
      const [x, y] = coordsOf(region[k]!)
      for (const [u, v] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]] as const) {
        if (u < 0 || v < 0 || u >= SIZE || v >= SIZE) continue
        const next = String.fromCharCode(97 + u, 97 + v) as Point
        const stone = board.at(next)
        if (stone) touches.add(stone)
        else if (!own.has(next)) {
          own.add(next)
          region.push(next)
        }
      }
    }
    if (touches.size === 1) lead += region.length * (touches.has('B') ? 1 : -1)
  }
  return lead
}

export function leadsOf(found: Found): [number, number] {
  const table = new Table(found, found.places, 1)
  const land = landOf(found, found.places)
  return [land + table.lead(BLACK), land + table.lead(WHITE)]
}
const hotOf = ({ places }: Found) => places.filter(({ heat }) => heat >= 0.5)

function base(found: Found, turn: Color) {
  const leads = leadsOf(found)
  const again = [recount(found, 'B'), recount(found, 'W')]
  if (leads.join() !== again.join()) return null
  return { turn, black: names(found.black), white: names(found.white), leads, line: names(lineOf(found, turn)) }
}

export function makePrice(found: Found) {
  const [place, ...rest] = hotOf(found)
  if (!place || rest.length || place.sente !== 'both') return null
  const gap = place.black - place.white
  if (Math.abs(place.heat * 2 - gap) > 0.05) return null
  const own = base(found, found.turn)
  if (!own || own.leads[0] - own.leads[1] !== gap) return null
  return { ask: 'price' as const, ...own, price: { points: names(place.points), gap, black: names(lineOf(found, 'B')), white: names(lineOf(found, 'W')) } }
}

/** Ход в место и чего он грозит: сколько даст второй ход подряд по сравнению с ответом соперника. */
function threat(found: Found, turn: Color) {
  const table = new Table(found, found.places, 1)
  const side = sideOf(turn)
  const sign = side === BLACK ? 1 : -1
  const [top, next] = table.options(side)
  if (!top || next?.value === top.value) return null
  const local = (isBlack: boolean) => sign * outcome([top.game], isBlack)
  return { point: table.nameOf(top.point), due: local(side === BLACK) - local(side !== BLACK), heat: priceOf(top.game).heat, form: formOf(top.game) }
}
export function makeSente(found: Found, turn: Color) {
  const [place, ...rest] = hotOf(found)
  if (!place || rest.length) return null
  const isSente = place.sente === turn
  if (!isSente && place.sente !== 'both') return null
  const own = base(found, turn)
  const move = threat(found, turn)
  if (!own || !move || !Number.isInteger(move.due)) return null
  const gap = Math.abs(place.black - place.white)
  // Похожее на ничью между сэнтэ и готэ не берём: спорить не о чем, а путаница останется.
  if (isSente ? move.due < gap * 2 || move.due < 2 : move.due > gap || move.heat > place.heat * 0.6) return null
  return { ask: 'sente' as const, ...own, sente: { point: name(move.point), isSente, due: move.due, line: own.line } }
}

export function makeChoose(found: Found, turn: Color) {
  const own = base(found, turn)
  if (!own) return null
  const table = new Table(found, found.places, 1)
  const side = sideOf(turn)
  const options = table.options(side)
  const top = options[0]?.value
  if (top === undefined || options.filter(({ value }) => value === top).length !== 1 || top <= table.skip(side)) return null
  const first = table.areas.map((_, area) => options.find((option) => option.area === area))
  const list = first.flatMap((option, area) => {
    if (!option) return []
    const { heat, black, white, sente } = found.places[area]!
    const loss = top - option.value
    const isHot = heat >= 0.5
    if (!isHot && black !== white) return []
    return [{ point: name(table.nameOf(option.point)), loss, kind: isHot ? 'live' : 'dame', ...(isHot && { price: black - white, ...(sente !== 'both' && { sente: sente === turn ? 'mine' : 'theirs' }) }) }]
  })
  if (list.some(({ loss }) => !Number.isInteger(loss))) return null
  // По одному пункту внутри своей и чужой земли, подальше от спорных мест.
  const grid = gridOf(found)
  const busy = found.places.flatMap(({ points }) => points)
  const land = { B: [] as Point[], W: [] as Point[] }
  for (const at of grid.points()) {
    if (grid.cells[at] || busy.includes(pointOn(grid, at))) continue
    const near = grid.around.map((way) => grid.cells[at + way])
    const point = pointOn(grid, at)
    const region = grid.emptyRegion(at)
    if (region.region.length < 3) continue
    const touches = region.region.reduce((all, one) => all | grid.around.reduce((sum, way) => sum | (grid.cells[one + way]! <= 2 ? grid.cells[one + way]! : 0), 0), 0)
    if (touches === BLACK && !near.includes(WHITE)) land.B.push(point)
    if (touches === WHITE && !near.includes(BLACK)) land.W.push(point)
  }
  const loss = top - table.skip(side) + 1
  const inside = (color: Color, kind: 'own' | 'foe') => {
    const point = land[color][Math.floor(land[color].length / 2)]
    return point ? [{ point: name(point), loss, kind }] : []
  }
  return { ask: 'choose' as const, ...own, options: [...list, ...inside(turn, 'own'), ...inside(otherColor(turn), 'foe')] }
}

export function makePlay(found: Found, turn: Color) {
  const own = base(found, turn)
  const tree = own && treeOf(found, found.places, turn)
  if (!tree || tree.some(({ good }) => !good.length)) return null
  return {
    ask: 'play' as const,
    ...own,
    tree: tree.map(({ good, bad, other }) => ({
      good: good.map(([point, reply, next]) => [name(point), reply && name(reply), next] as const),
      bad: bad.map(([point, loss]) => [name(point), loss] as const),
      other,
    })),
  }
}
