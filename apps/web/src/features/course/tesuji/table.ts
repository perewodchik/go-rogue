// Позиции курса «Приёмы». Ходы и ответы посчитал curriculum/tesuji, здесь их поворачивают и меняют цвет.
import type { View } from '@tropa/board'
import type { LifeTurn } from '@tropa/content'
import { type Color, otherColor, type Point } from '@tropa/go'
import { type Turn, turnBack, turnMoves } from '../corners/line.ts'
import { nameOf, toPoint } from '../positions.ts'
import { setupOf } from '../shapes/shape.ts'
import positions from './positions.json' with { type: 'json' }

/** catch: поймать, join: связать, save: спасти, form: хорошая форма. */
export type Aim = 'catch' | 'join' | 'save' | 'form'
interface Position {
  /** Чей ход. */
  turn: Color
  /** Чего добиваются. */
  aim: Aim
  black: string
  white: string
  /** Камни, о которых спор. */
  marks: string
  /** Какую часть доски занимает позиция: x от и до, y от и до. */
  box: number[]
  /** Решение: ходы по очереди. */
  line: string
  turns: LifeTurn[]
  /** Страница Sensei's Library или партия и ход. */
  source?: string
  game?: string
}
const LIST = positions as unknown as Record<string, Position>

/** Позиция на доске: isSwapped меняет цвета, turn поворачивает. */
export interface Look {
  position: string
  isSwapped?: boolean
  turn?: Turn
}
export const positionOf = ({ position }: Pick<Look, 'position'>): Position => {
  const found = LIST[position]
  if (!found) throw new Error(`Нет такой позиции: ${position}`)
  return found
}
const split = (points: string) => points.split(' ').filter(Boolean)

/** Пункты дерева на доске ученика: 'Q16 R14'. */
export const movesOn = ({ turn = 0 }: Look, points: string): string =>
  turnMoves(
    split(points)
      .map((point) => nameOf(point as Point))
      .join(' '),
    turn,
  )
/** Пункт с доски ученика обратно в дерево. */
export const toTree = ({ turn = 0 }: Look, point: Point): Point => toPoint(turnBack(nameOf(point), turn))

export function boardOf(look: Look): string {
  const { black, white, turn } = positionOf(look)
  const [one, two] = [split(movesOn(look, black)), split(movesOn(look, white))]
  return look.isSwapped ? setupOf(two, one, otherColor(turn)) : setupOf(one, two, turn)
}
/** Спорные камни: на них стоит знак. */
export const marksOf = (look: Look): string[] => split(movesOn(look, positionOf(look).marks))

const LAST = 18
/** Одиннадцать линий вокруг позиции. */
const REACH = 10
export function viewOf(look: Look): View {
  const [x0, x1, y0, y1] = positionOf(look).box as [number, number, number, number]
  const from = (a: number, b: number) => Math.min(Math.max(Math.floor((a + b - REACH) / 2), 0), LAST - REACH)
  const [left, top] = [from(x0, x1), from(y0, y1)]
  const { turn = 0 } = look
  const [x, y] = [turn & 1 ? LAST - REACH - left : left, turn & 2 ? LAST - REACH - top : top]
  const [a, b] = turn & 4 ? [y, x] : [x, y]
  return { size: LAST + 1, x0: a, y0: b, x1: a + REACH, y1: b + REACH }
}

/** Стороны по очереди, цвет через раз: запоминается приём, а не место на доске. */
const TURNS: readonly Turn[] = [3, 5, 6, 1, 7, 2, 4, 0]
export const lookFor = (position: string, round: number): Look => ({
  position,
  turn: TURNS[round % TURNS.length]!,
  isSwapped: round % 2 === 0,
})
