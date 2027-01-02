// Чему научил урок, одной позицией: для итогового листа и для доски на телефоне.
import type { Diagram, LessonStep } from '@tropa/content'
import { Board, type Color, type Point } from '@tropa/go'

export interface Technique {
  /** Позиция после хода, ради которого был урок. */
  position: Diagram
  /** Последний ход: вокруг него и смотрим. */
  move: Point | null
  /** Это ответ ученика, его отмечаем. */
  isAnswer: boolean
}

const hasStones = ({ position }: LessonStep): boolean =>
  position.black.length + position.white.length + position.moves.length > 0

/** Первая задача урока и её верный ход. Задач нет: первая показанная диаграмма с ходами, потом любая. */
export function techniqueOf(steps: readonly LessonStep[]): Technique | null {
  const solve = steps.find((step) => step.kind === 'solve')
  if (solve?.kind === 'solve') {
    const own = solve.line.findIndex((move) => move[0] === solve.answers)
    return playedOut(solve.position, solve.line.slice(0, own + 1), true)
  }
  const shown = steps.filter((step) => step.kind === 'show' && !step.trap && hasStones(step))
  const best = shown.find(({ position }) => position.moves.length) ?? shown[0] ?? steps.find(hasStones)
  return best ? playedOut(best.position, best.position.moves, false) : null
}

function playedOut(position: Diagram, moves: readonly string[], isAnswer: boolean): Technique {
  const board = Board.from(position)
  for (const move of moves) {
    const point = move.slice(1)
    board.play({ color: move[0] as Color, point: point === '--' ? null : point })
  }
  const last = moves.at(-1)?.slice(1)
  const { territory: _, count: __, parts: ___, ...rest } = position
  return {
    position: { ...rest, ...board.stones(), moves: [], labels: {}, marks: [] },
    move: last && board.at(last) ? last : null,
    isAnswer,
  }
}
