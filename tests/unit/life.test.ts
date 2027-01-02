// Сборники на жизнь и смерть: каждый записанный ответ возможен на настоящей доске и виден на экране.
import { crop } from '@tropa/board'
import { type Board, type Color, coordsOf, type Move, type Point, replay } from '@tropa/go'
import { expect, test } from 'vitest'
import {
  lifeAnswer,
  lifeMoves,
  type LifeBookId,
  lifeBooks,
  type LifeProblem,
  type LifeTurn,
  loadLifeAnswers,
} from '@tropa/content'

const answers = { cho: await loadLifeAnswers('cho'), senseis: await loadLifeAnswers('senseis') }
const BOOKS = Object.keys(answers) as LifeBookId[]
const setup = ({ black, white }: LifeProblem) => ({ size: 19, black, white })
const split = (points: string) => points.split(' ')

/** Обходит все пути дерева: позиция на доске, положение и ходы до него. */
function walk(
  problem: LifeProblem,
  visit: (board: Board, turn: LifeTurn, isStraight: boolean) => void,
): void {
  const turns = answers[problem.book].get(problem.n)!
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

/** В первых двух сотнях задач с этими номерами пока нет: в сборнике на их месте заглушка. */
const GAPS = [101, 102, 104, 149, 151, 165]

test('Чо Чикун: номера как в книге', () => {
  const numbers = Array.from({ length: 200 }, (_, i) => i + 1)
  const own = lifeBooks.cho.map(({ n }) => n)
  expect(own.filter((n) => n <= 200)).toEqual(numbers.filter((n) => !GAPS.includes(n)))
  // Дальше пропусков много, и они заполняются: важно, чтобы номера шли по порядку и без повторов.
  expect(own).toEqual([...new Set(own)].sort((a, b) => a - b))
  expect(own.at(-1)).toBeLessThanOrEqual(900)
})

test('Sensei’s Library: номера подряд, у каждой задачи своя позиция и страница', () => {
  const own = lifeBooks.senseis
  // Решённое хранится под постоянным ключом, номер на экране это место по сложности.
  expect(own.map(({ key }) => key!).sort((a, b) => a - b)).toEqual(own.map((_, i) => i + 1))
  expect(own.map(({ n }) => n)).toEqual(own.map((_, i) => i + 1))
  expect(new Set(own.map(({ black, white }) => `${black.join()}/${white.join()}`)).size).toBe(own.length)
  for (const { source } of own) expect(source).toMatch(/^https:\/\/senseis\.xmp\.net\/\?/)
})

test.each(BOOKS)('%s: у каждой задачи есть ответы', (book) =>
  expect([...answers[book].keys()]).toEqual(lifeBooks[book].map(({ n }) => n)),
)

test.each(
  BOOKS.flatMap((book) => lifeBooks[book]).map((problem) => [problem.book, problem.n, problem] as const),
)('%s, задача %i: ходы и ответы по правилам, у каждого пути есть конец', (_, __, problem) => {
  const view = crop(setup(problem))
  const isSeen = (point: Point) => {
    const [x, y] = coordsOf(point)
    return x >= view.x0 && x <= view.x1 && y >= view.y0 && y <= view.y1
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
})

test('На верный ход белые отвечают так, чтобы дошло до ко, а не умирают чисто', () => {
  const first = (n: number, point: Point) => lifeAnswer(answers.cho.get(n)![0]!, point)
  // Ответ ac в задаче 24 отдавал группу без ко.
  expect(first(24, 'ab').reply).toBe('aa')
  const after = answers.cho.get(24)![first(24, 'ab').next!]!
  expect(lifeAnswer(after, 'ba')).toEqual({ good: 1, end: 'ko' })
})

test('Белые, которым ко только продлевает жизнь, мертвы: в этих задачах решение не кончается словом «ко»', () => {
  // При глубине 27 расчёт принимал их за ко: каждая угроза удлиняет путь.
  for (const n of [128, 161, 200, 201, 206, 298, 356, 358, 360, 369, 371, 373, 386, 387, 411, 423, 426]) {
    expect(lifeBooks.cho.find((problem) => problem.n === n)!.worth, `${n}`).toBe(4)
    for (const turn of answers.cho.get(n)!)
      for (const { good, end } of Object.values(turn)) if (good) expect(end, `${n}`).not.toBe('ko')
  }
})

test('Изогнутая четвёрка отмечена в ответе, которым кончается задача', () => {
  for (const { n } of lifeBooks.cho.filter(({ worth }) => worth === 3))
    for (const turn of answers.cho.get(n)!)
      for (const { good, end, bent } of Object.values(turn)) if (good && end) expect(bent, `${n}`).toBe(1)
})

test('Чо Чикун, 19: белые мертвы после ac, ea и ba, а не дошли до ко', () => {
  const turns = answers.cho.get(19)!
  const afterFirst = lifeAnswer(turns[0]!, 'ac')
  const afterSecond = lifeAnswer(turns[afterFirst.next!]!, 'ea')
  expect(lifeAnswer(turns[afterSecond.next!]!, 'ba')).toEqual({ good: 1, end: 'done' })
  expect(turns.flatMap((turn) => Object.values(turn)).some(({ end }) => end === 'ko')).toBe(false)
})
