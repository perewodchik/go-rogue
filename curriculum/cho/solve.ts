// Одна задача на жизнь и смерть: из позиции и настроек перебора в дерево ответов.
import { crop } from '../../packages/board/src/view/crop.ts'
import { Board, coordsOf, type Point } from '../../packages/go/src/index.ts'
import { battlefield, near } from './area.ts'
import { type Goal, Judge } from './judge.ts'
import { growTree, type Turn } from './tree.ts'

export interface Tune {
  /** По умолчанию 3: на самый край области группа ходить не может. */
  reach?: number
  weak?: number
  threats?: number
  /** 0: чужие дыхания снаружи не добавляем, область и так велика. Нужные пункты тогда в plus. */
  strike?: 0
  /** Камни группы, если это не все камни цвета. */
  stones?: string
  /** Область боя целиком. */
  area?: string
  /** Чего не хватило в найденной области. */
  plus?: string
  bent?: string
  /** Наружные пункты, которые нападающий всегда успеет занять: считаем, что его камни уже там. */
  filled?: string
}
export interface Source {
  n: number
  goal: Goal
  black: string
  white: string
  /** Живут, но двух глаз не строят. */
  seki?: true
  /** Перебор не сошёлся: в сборнике на этом номере заглушка. */
  skip?: true
  tune?: Tune
}
/**
 * Подсказка, которую доказал перебор. swap: ключевой ход решающего это и лучший ход соперника.
 * outside: ход снаружи, от своих живых камней. inside: ход внутрь.
 */
export type Hint = 'swap' | 'outside' | 'inside'
export interface Built {
  n: number
  worth: number
  hint: Hint
  turns: Turn[]
}

const split = (points: string) => points.split(' ')

/** Расчёт для задачи. limit: сколько позиций перебрать, прежде чем сдаться. */
export function judgeOf({ goal, ...source }: Omit<Source, 'n'>, limit?: number): Judge {
  const { reach = 3, weak = 0, threats = 3, strike, ...tune } = source.tune ?? {}
  const black = split(source.black)
  const white = split(source.white)
  const target = goal === 'kill' ? 'W' : 'B'
  const stones = tune.stones ? split(tune.stones) : target === 'W' ? white : black
  const found = tune.area
    ? split(tune.area)
    : battlefield({ size: 19, black, white }, target, stones, { reach, weak, canStrike: goal === 'live' && strike !== 0 })
  const view = crop({ size: 19, black, white })
  const area = [...new Set([...found, ...(tune.plus ? split(tune.plus) : [])])].filter((point) => {
    const [x, y] = coordsOf(point)
    return x >= view.x0 && x <= view.x1 && y >= view.y0 && y <= view.y1
  })
  const filled = tune.filled ? split(tune.filled) : []
  const task = {
    black: target === 'W' ? [...black, ...filled] : black,
    white: target === 'B' ? [...white, ...filled] : white,
    ...{ target, stones, area },
  } as const
  return new Judge({ goal, task, real: { black, white }, limit, threats })
}

export function solve(source: Source, limit?: number): Built {
  const { n, tune } = source
  const judge = judgeOf(source, limit)
  const bent = tune?.bent ? split(tune.bent) : []
  const turns = growTree(judge, { right: 5, wrong: 3, hope: 13, bent })
  const hint = hintOf(judge, goodOf(turns[0]!), Board.from({ size: 19, black: split(source.black), white: split(source.white) }))
  return { n, worth: turns[0]!.worth, hint, turns }
}

const goodOf = ({ moves }: Turn) => Object.keys(moves).filter((move) => move !== 'else' && moves[move]!.good)

export function hintOf(judge: Judge, good: readonly Point[], board: Board): Hint {
  const { start, me, rival } = judge
  const isShared = good.some((point) => {
    const taken = judge.move(start, point, rival)
    return taken && judge.worth(taken, me, 4) === 0
  })
  if (isShared) return 'swap'
  if (judge.goal === 'kill') {
    const open = outsideOf(board)
    return good.some((point) => open.has(point)) ? 'outside' : 'inside'
  }
  const reaches = (point: Point) => near(board, point).some((side) => board.at(side) === 'B')
  return good.some(reaches) ? 'outside' : 'inside'
}

/** Всё, куда можно дойти с открытой доски, не перешагивая через белых. Пленники внутри группы сюда не входят. */
function outsideOf(board: Board): Set<Point> {
  const open = new Set<Point>(['ss'])
  for (const point of open)
    for (const next of near(board, point)) if (board.at(next) !== 'W') open.add(next)
  return open
}

/** Одинаковые ответы на разные ходы пишем один раз: "aa ba ca": ответ. */
export function pack({ n, worth, hint, turns }: Built) {
  return {
    n,
    worth,
    hint,
    turns: turns.map(({ moves }) => {
      const same = new Map<string, string[]>()
      for (const [move, answer] of Object.entries(moves)) {
        const text = JSON.stringify(answer)
        same.set(text, [...(same.get(text) ?? []), move])
      }
      return Object.fromEntries([...same].map(([text, points]) => [points.join(' '), JSON.parse(text) as unknown]))
    }),
  }
}

export type Packed = ReturnType<typeof pack>
