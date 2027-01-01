import { Board, catchFrom, type Color, otherColor } from '@tropa/go'
import { expect, test } from 'vitest'
import { findLesson, sourceProblems, sourceSteps } from './index.ts'

const ladders = [
  ...['1.01', '1.23'].flatMap((id) => [
    ...sourceSteps(findLesson(id)!).flatMap((step) => (step.kind === 'solve' ? [step] : [])),
    ...sourceProblems(id),
  ]),
  // Где ходит беглец, лестница как раз не работает.
].filter(({ line, answers }) => line.length >= 3 && line[0]![0] === answers)

test.each(ladders.map((step, i) => ({ i, step })))('лестница $i и правда ловит беглеца', ({ step }) => {
  const board = Board.from(step.position)
  const first = step.line[0]!
  const color = first[0] as Color
  expect(board.play({ color, point: first.slice(1) }).ok).toBe(true)
  const { black, white } = board.stones()
  const runners = (color === 'B' ? white : black).filter((stone) => board.liberties(stone).length === 1)
  expect(runners.length).toBeGreaterThan(0)
  // Беглец отвечает первым ходом решения, дальше обе стороны читает программа.
  const reply = step.line[1]!
  expect(board.play({ color: otherColor(color), point: reply.slice(1) }).ok).toBe(true)
  expect(catchFrom(board, reply.slice(1))).not.toBeNull()
})
