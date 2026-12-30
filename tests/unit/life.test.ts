// Сборник «Жизнь и смерть»: каждый записанный ответ возможен на настоящей доске и виден на экране.
import { crop } from '@tropa/board'
import { type Board, type Color, coordsOf, type Move, type Point, replay } from '@tropa/go'
import { expect, test } from 'vitest'
import {
  lifeAnswer,
  lifeMoves,
  type LifeProblem,
  lifeProblems,
  type LifeTurn,
  loadLifeAnswers,
} from '@tropa/content'

const answers = await loadLifeAnswers()
const setup = ({ black, white }: LifeProblem) => ({ size: 19, black, white })
const split = (points: string) => points.split(' ')

/** Обходит все пути дерева: позиция на доске, положение и ходы до него. */
function walk(
  problem: LifeProblem,
  visit: (board: Board, turn: LifeTurn, isStraight: boolean) => void,
): void {
  const turns = answers.get(problem.n)!
  const seen = new Set<string>()
  const go = (moves: Move[], at: number, isStraight: boolean) => {
    const board = replay(setup(problem), moves)
    const { black, white } = board.stones()
    const key = [at, isStraight, black.join(''), white.join('')].join('/')
    if (seen.has(key)) return
    seen.add(key)
    const turn = turns[at]!
    visit(board, turn, isStraight)
    for (const [points, { reply, next, good }] of Object.entries(turn))
      for (const point of split(points)) {
        if (next === undefined) continue
        const own = point === 'else' ? null : point
        go(
          [...moves, { color: 'B', point: own }, { color: 'W', point: reply ?? null }],
          next,
          isStraight && !!good,
        )
      }
  }
  go([], 0, true)
}

/** Задач с этими номерами пока нет: в сборнике на их месте заглушка. */
const GAPS = [63, 85, 101, 102, 104, 108, 109, 123, 125, 139, 149, 151, 165, 196]

test('номера как в книге, у каждой задачи есть ответы', () => {
  const numbers = Array.from({ length: 200 }, (_, i) => i + 1)
  expect(lifeProblems.map(({ n }) => n)).toEqual(numbers.filter((n) => !GAPS.includes(n)))
  expect([...answers.keys()]).toEqual(lifeProblems.map(({ n }) => n))
})

test.each(lifeProblems.map((problem) => [problem.n, problem] as const))(
  'задача %i: ходы и ответы по правилам, у каждого пути есть конец',
  (_, problem) => {
    const view = crop(setup(problem))
    const isSeen = (point: Point) => {
      const [x, y] = coordsOf(point)
      return x <= view.x1 && y <= view.y1
    }
    const play = (board: Board, color: Color, point: Point) => {
      expect(board.refusal(color, point), `${color}${point}`).toBeNull()
      board.play({ color, point })
    }
    walk(problem, (board, turn, isStraight) => {
      const listed = Object.keys(turn).flatMap(split)
      expect(new Set(listed).size).toBe(listed.length)
      expect(listed).toContain('else')
      if (isStraight) expect(lifeMoves(turn).length).toBeGreaterThan(0)
      for (const point of listed) {
        const { reply, next, end, eyes, good } = lifeAnswer(turn, point)
        expect(next === undefined, 'дальше или конец').toBe(end !== undefined)
        if (good) expect(end).not.toBe('lost')
        const after = board.copy()
        if (point !== 'else') {
          expect(isSeen(point), `${point} видно`).toBe(true)
          play(after, 'B', point)
        } else after.play({ color: 'B', point: null })
        if (reply) {
          expect(isSeen(reply), `${reply} видно`).toBe(true)
          play(after, 'W', reply)
        }
        // Мимо боя: по дороге к решению ответ белых есть всегда, какой бы пункт ни выбрали.
        if (point === 'else' && isStraight && reply)
          for (const aside of board.points()) {
            if (board.at(aside) || listed.includes(aside) || board.refusal('B', aside)) continue
            const stray = board.copy()
            stray.play({ color: 'B', point: aside })
            expect(stray.refusal('W', reply), `B${aside} W${reply}`).toBeNull()
          }
        if (eyes) expect(eyes.length).toBeGreaterThan(1)
      }
    })
  },
)
