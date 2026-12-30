// Позиции курса «Живые и мёртвые формы». Ответы и деревья посчитал curriculum/shapes,
// здесь их только поворачивают.
import type { View } from '@tropa/board'
import type { LifeTurn } from '@tropa/content'
import { type Color, coordsOf, otherColor, type Point, pointAt } from '@tropa/go'
import { cornerView, type Turn, turnMoves } from '../corners/line.ts'
import { nameOf } from '../positions.ts'
import positions from './positions.json' with { type: 'json' }

/** turn: решает очередь хода. */
export type Status = 'alive' | 'dead' | 'turn' | 'ko'
export const STATUSES: readonly Status[] = ['alive', 'dead', 'turn', 'ko']
interface Position {
  at: 'corner' | 'side' | 'center'
  status: Status
  /** Группа, о которой спрашивают, и соперник вокруг неё. Пункты через пробел. */
  own: string
  foe: string
  /** Первые ходы, которыми убивают и спасают. */
  kills: string[]
  saves: string[]
  /** Лучшая игра, если первым ходит соперник или сама группа. */
  foeLine: string
  ownLine: string
  goal?: 'kill' | 'live'
  turns?: LifeTurn[]
}
const LIST = positions as unknown as Record<string, Position>
export const POSITION_NAMES = Object.keys(LIST)

/** Позиция, как она стоит на доске: каким цветом группа и в каком углу. */
export interface Look {
  position: string
  color?: Color
  turn?: Turn
}
export const positionOf = ({ position }: Look): Position => {
  const found = LIST[position]
  if (!found) throw new Error(`Нет такой позиции: ${position}`)
  return found
}
export const statusOf = (look: Look): Status => positionOf(look).status

const split = (points: string) => points.split(' ').filter(Boolean)
const namesOf = (points: string) =>
  split(points)
    .map((point) => nameOf(point as Point))
    .join(' ')
/** Ходы позиции на повёрнутой доске: 'Q16 R14'. */
export const movesOn = ({ turn = 0 }: Look, points: string): string => turnMoves(namesOf(points), turn)

/** Камни вперемешку, пропуски вместо недостающих: так доска читает расстановку. next: чей ход. */
export function setupOf(black: readonly string[], white: readonly string[], next: Color): string {
  const pairs = Array.from({ length: Math.max(black.length, white.length) }, (_, i) => [
    black[i] ?? '-',
    white[i] ?? '-',
  ])
  return [...pairs.flat(), '-', '-', ...(next === 'W' ? ['-'] : [])].join(' ')
}
/** who: чей ход, группы или соперника. */
export function boardOf(look: Look, who: 'own' | 'foe'): string {
  const { own, foe } = positionOf(look)
  const color = look.color ?? 'B'
  const [mine, theirs] = [split(movesOn(look, own)), split(movesOn(look, foe))]
  const next = who === 'own' ? color : otherColor(color)
  return color === 'B' ? setupOf(mine, theirs, next) : setupOf(theirs, mine, next)
}

const LAST = 18
const HALF = 5
/** Одиннадцать линий вокруг группы: угол, середина стороны или середина доски. */
export function viewOf(look: Look): View {
  const { turn = 0 } = look
  const { at } = positionOf(look)
  if (at === 'corner') return cornerView(turn)
  const middle = LAST / 2
  const [x, y] = at === 'side' ? turnedXY(middle, 0, turn) : [middle, middle]
  const from = (value: number) => Math.min(Math.max(value - HALF, 0), LAST - HALF * 2)
  const [x0, y0] = [from(x), from(y)]
  return { size: LAST + 1, x0, y0, x1: x0 + HALF * 2, y1: y0 + HALF * 2 }
}
function turnedXY(x: number, y: number, turn: Turn): readonly [number, number] {
  const [a, b] = [turn & 1 ? LAST - x : x, turn & 2 ? LAST - y : y]
  return turn & 4 ? [b, a] : [a, b]
}
/** Пункт повёрнутой доски обратно туда, где он в расчёте. */
export function pointBack({ turn = 0 }: Look, point: Point): Point {
  const [x, y] = coordsOf(point)
  const [a, b] = turn & 4 ? [y, x] : [x, y]
  return pointAt(turn & 1 ? LAST - a : a, turn & 2 ? LAST - b : b)
}

/** Ходы, которые объясняют ответ. Мёртвую спасают впустую, остальных пробует убить соперник. */
export function reasonOf(look: Look): { who: 'own' | 'foe'; line: string } {
  const { status, foeLine, ownLine } = positionOf(look)
  return status === 'dead' && ownLine
    ? { who: 'own', line: movesOn(look, ownLine) }
    : { who: 'foe', line: movesOn(look, foeLine) }
}
