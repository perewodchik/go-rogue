// Собирает позиции курса «Приёмы»: node curriculum/tesuji/build.ts [черновик]
//
// Доски двух родов: задачи Sensei's Library (positions.ts) и позиции из партий (found.json, их нашли mine.ts, seek.ts
// и form.ts). Дерево ответов строит и доказывает перебор. Форму судит KataGo: там верный ход, и сразу всё.
// Слово «черновик» пробует все отобранные задачи и пишет их в .work/tesuji-draft.json, чтобы было из чего выбирать.
import { readFileSync, writeFileSync } from 'node:fs'
import { Board, type Color, coordsOf, type Point } from '../../packages/go/src/index.ts'
import { BLACK, type Side, WHITE } from '../../packages/go/src/grid.ts'
import type { Aim } from './judge.ts'
import { USED, type Used } from './positions.ts'
import { other } from './solver.ts'
import { growTree } from './tree.ts'

const OUT = new URL('../../apps/web/src/features/course/tesuji/positions.json', import.meta.url)
interface Collected {
  id: string
  source: string
  size: number
  toMove: Color
  black: string
  white: string
}
const all = new Map(
  (JSON.parse(readFileSync(new URL('../senseis/problems.json', import.meta.url), 'utf8')) as Collected[]).map((own) => [own.id, own]),
)
const split = (text: string) => text.split(' ').filter(Boolean) as Point[]

/** Позиция из партии. Лишние камни убраны, только у формы доска осталась целой. */
export interface Found {
  aim: Aim | 'form'
  color: Color
  black: string
  white: string
  marks: string
  deep: number
  game: string
  ply: number
  /** Верные ходы, если их назвала KataGo. */
  goods?: string
}
interface Stand {
  aim: Aim
  color: Color
  black: string
  white: string
  marks: string
  deep: number
  size?: number
}
function boxOf(points: Point[], pad: number): number[] {
  const xy = points.map(coordsOf)
  return [0, 1].flatMap((axis) => {
    const values = xy.map((own) => own[axis]!)
    return [Math.max(0, Math.min(...values) - pad), Math.min(18, Math.max(...values) + pad)]
  })
}
function grown({ aim, color, black, white, marks, deep, size = 19 }: Stand) {
  const board = Board.from({ size, black: split(black), white: split(white) })
  const { grid } = board
  const me: Side = color === 'B' ? BLACK : WHITE
  const isAttack = aim === 'catch' || aim === 'join'
  const isPair = aim === 'join' || aim === 'cut'
  const spots = split(marks).map((point) => board.indexOf(point))
  const seeds = spots.flatMap((at) => {
    const { stones, liberties } = grid.group(at)
    return [...stones, ...liberties].map((point) => grid.coords(point))
  })
  const area = grid.points().filter((at) => {
    const [x, y] = grid.coords(at)
    return seeds.some(([a, b]) => Math.max(Math.abs(a - x), Math.abs(b - y)) <= 2)
  })
  const { turns, line } = growTree({
    task: {
      ...{ grid, attacker: isAttack ? me : other(me), learner: me, area, keep: [], budget: 400_000 },
      catches: isPair ? [] : spots,
      join: isPair ? spots : [],
    },
    deep,
    name: (at) => board.pointOf(at)!,
  })
  return {
    ...{ turn: color, aim, black, white, marks: spots.flatMap((at) => board.names(grid.group(at).stones)).join(' ') },
    ...{ box: boxOf([...split(black), ...split(white), ...line], 1), line: line.join(' '), turns },
  }
}
export function solve({ id, aim, marks, deep }: Used) {
  const { size, toMove, black, white, source } = all.get(id)!
  return { ...grown({ aim, color: toMove, black, white, marks, deep, size }), source: source.split('?')[1]! }
}
export function solveFound({ aim, goods, game, ply, ...stand }: Found) {
  const from = { game: `${game.split('/').at(-1)}, ход ${ply}` }
  if (aim !== 'form') return { ...grown({ ...stand, aim }), ...from }
  const { color, black, white, marks } = stand
  const [best] = split(goods!)
  return {
    ...{ turn: color, aim, black, white, marks, box: boxOf([best!], 5), line: best! },
    ...{ turns: [{ [goods!]: { good: 1, end: 'done' }, else: { end: 'lost' } }], ...from },
  }
}

const [flag] = process.argv[1] === import.meta.filename ? process.argv.slice(2) : ["ничего"]
if (flag === 'черновик') {
  const list = [0, 1, 2, 3].flatMap((part) =>
    readFileSync(`.work/senseis-tesuji-${part}.jsonl`, 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line) as { id: string; aim: Aim; marks: Point[]; deep: number; firsts: Point[]; said: Point }),
  )
  const seen = new Set<string>()
  const ready: Record<string, unknown> = {}
  for (const { id, aim, marks, deep, firsts, said } of list) {
    if (deep < 2 || firsts.length !== 1 || firsts[0] !== said || seen.has(id)) continue
    try {
      const own = solve({ id, aim, marks: marks.join(' '), deep })
      const firsts = Object.entries(own.turns[0]!).flatMap(([points, { good }]) => (good ? points.split(' ') : []))
      if (firsts.join() !== said) throw new Error(`в широком поле верны ${firsts.join(' ')}, у автора ${said}`)
      seen.add(id)
      ready[id] = { ...own, deep, mark: marks.join(' ') }
    } catch (error) {
      console.log(id, aim, String(error).slice(0, 90))
    }
    writeFileSync('.work/tesuji-draft.json', JSON.stringify(ready))
  }
  console.log(`Собрано ${seen.size}`)
} else if (flag !== "ничего") {
  const found = JSON.parse(readFileSync(new URL('found.json', import.meta.url), 'utf8')) as Record<string, Found>
  const built = [
    ...USED.map((own) => [own.id, solve(own)] as const),
    ...Object.entries(found).map(([id, own]) => [id, solveFound(own)] as const),
  ]
  writeFileSync(OUT, `{\n${built.map(([id, own]) => `${JSON.stringify(id)}: ${JSON.stringify(own)}`).join(',\n')}\n}\n`)
  console.log(`Позиций ${built.length}`)
}
