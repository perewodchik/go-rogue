// Позиции курса «Атака и защита». Цены и причины посчитал KataGo, собирает curriculum/attack/build.ts.
import { type Turn, turnMoves } from '../corners/line.ts'
import type { Option } from '../where/positions.ts'
import positions from './positions.json' with { type: 'json' }

export interface Answer extends Option {
  /** Группа, а не ход: её камни. point это один из них. */
  stones?: string
  /** Сколько соперник потеряет, если не ответит на этот ход. */
  due?: number
}
export interface Position {
  /** move: куда пойти. group: какая группа слабее всех. force: на какой ход соперник обязан ответить. */
  ask: 'move' | 'group' | 'force'
  game: string
  setup: string
  /** Группа, о которой речь. */
  marks: string
  answers: Answer[]
  /** Лучший ход и что будет дальше. */
  line: string
}
const LIST = positions as unknown as Record<string, Position>

export function positionOf(name: string): Position {
  const found = LIST[name]
  if (!found) throw new Error(`Нет такой позиции: ${name}`)
  return found
}
export const split = (points: string): string[] => points.split(' ').filter(Boolean)

/** Девять частей доски поворачиваются вместе с ней. */
function turnPart(part: number, turn: Turn): number {
  let [x, y] = [part % 3, Math.floor(part / 3)]
  if (turn & 1) x = 2 - x
  if (turn & 2) y = 2 - y
  return turn & 4 ? y + 3 * x : x + 3 * y
}
/** Та же позиция, доска повёрнута. */
export function turned(position: Position, turn: Turn): Position {
  const go = (points: string) => turnMoves(points, turn)
  return {
    ...position,
    setup: go(position.setup),
    marks: go(position.marks),
    line: go(position.line),
    answers: position.answers.map(({ point, reply, best, stones, fact, ...own }) => ({
      ...own,
      point: go(point),
      ...(reply && { reply: go(reply) }),
      ...(best && { best: go(best) }),
      ...(stones && { stones: go(stones) }),
      ...(fact && {
        fact: {
          ...(fact.group && { group: { ...fact.group, stones: go(fact.group.stones) } }),
          ...(fact.area && { area: { ...fact.area, part: turnPart(fact.area.part, turn) } }),
        },
      }),
    })),
  }
}
/** Стороны по очереди: запоминается мысль, а не место на доске. */
const TURNS: readonly Turn[] = [3, 5, 6, 1, 7, 2, 4]
export const turnFor = (round: number): Turn => TURNS[round % TURNS.length]!
