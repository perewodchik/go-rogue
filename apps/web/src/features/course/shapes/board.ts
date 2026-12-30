// Доска из нескольких групп: камни всех позиций сразу и буква у каждой группы.
import { type Color, coordsOf, otherColor, pointAt } from '@tropa/go'
import { nameOf, toPoint } from '../positions.ts'
import type { WholeBoard } from './lesson.ts'
import { movesOn, positionOf, setupOf } from './shape.ts'

const LETTERS = 'ABCD'
export const letterOf = (group: number): string => LETTERS[group]!
const split = (points: string) => points.split(' ').filter(Boolean)

/** Камни доски по цветам. */
export function stonesOf({ groups, black, white }: WholeBoard): Record<Color, string[]> {
  const stones: Record<Color, string[]> = { B: split(black), W: split(white) }
  for (const look of groups) {
    const { own, foe } = positionOf(look)
    const color = look.color ?? 'B'
    stones[color].push(...split(movesOn(look, own)))
    stones[otherColor(color)].push(...split(movesOn(look, foe)))
  }
  return stones
}
export function wholeSetup(board: WholeBoard): string {
  const { B, W } = stonesOf(board)
  return setupOf(B, W, board.color)
}
/** Буква стоит на пустом пункте у камней своей группы: 'S19': 'A'. */
export function lettersOn(board: WholeBoard): Record<string, string> {
  const { B, W } = stonesOf(board)
  const taken = new Set([...B, ...W])
  return Object.fromEntries(
    board.groups.map((look, group) => {
      const own = split(movesOn(look, positionOf(look).own))
      const free = own.flatMap(around).filter((name) => !taken.has(name))
      // Пункт, которого касается больше всего камней группы, лежит внутри неё.
      const touch = (name: string) => free.filter((other) => other === name).length
      return [free.sort((a, b) => touch(b) - touch(a))[0]!, letterOf(group)]
    }),
  )
}
const SIDES = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const
function around(name: string): string[] {
  const [x, y] = coordsOf(toPoint(name))
  return SIDES.map(([dx, dy]) => [x + dx, y + dy] as const)
    .filter(([a, b]) => Math.min(a, b) >= 0 && Math.max(a, b) <= 18)
    .map(([a, b]) => nameOf(pointAt(a, b)))
}
/** Ход, который спасает свою группу или убивает чужую. Пусто: все группы уже решены. */
export function keyMove({ groups, answer, color }: WholeBoard): string {
  if (answer === undefined) return ''
  const look = groups[answer]!
  const { foeLine, ownLine } = positionOf(look)
  const line = movesOn(look, (look.color ?? 'B') === color ? ownLine : foeLine)
  return split(line)[0]!
}
