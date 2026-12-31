// Какие задачи Sensei's Library годятся в «Приёмы»: node curriculum/tesuji/senseis.ts [часть] [частей]
//
// Чего добиваются, видно по ответу автора: что снято, что стало одной группой, что уцелело.
// Верный первый ход находит перебор, с ответом автора его только сверяют. Итог в .work/senseis-tesuji-<часть>.jsonl.
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs'
import { Board, type Color, type Point } from '../../packages/go/src/index.ts'
import { BLACK, type Side, WHITE } from '../../packages/go/src/grid.ts'
import type { Aim } from './judge.ts'
import { other, Solver, TooHard } from './solver.ts'

interface Collected {
  id: string
  topic: string
  title: string
  source: string
  tags: string[]
  size: number
  toMove: Color
  black: string
  white: string
  task: string
  answers: { caption: string; moves: string }[]
}
export interface Checked {
  id: string
  aim: Aim
  marks: Point[]
  deep: number
  /** Верные первые ходы и ответ автора. */
  firsts: Point[]
  said: Point
}
const BUDGET = 6000
const all = JSON.parse(readFileSync(new URL('../senseis/problems.json', import.meta.url), 'utf8')) as Collected[]
const split = (text: string) => text.split(' ').filter(Boolean) as Point[]

function check(own: Collected): Checked[] {
  const { size, toMove } = own
  const board = Board.from({ size, black: split(own.black), white: split(own.white) })
  const { grid } = board
  const me: Side = toMove === 'B' ? BLACK : WHITE
  const foe = other(me)
  const found: Checked[] = []
  for (const { moves } of own.answers) {
    const line = moves.split(' ').filter((move) => /^[BW][a-s]{2}$/.test(move))
    if (!line.length || line[0]![0] !== toMove) continue
    const after = Board.from({ size, black: split(own.black), white: split(own.white) })
    if (!line.every((move) => after.play({ color: move[0] as Color, point: move.slice(1) as Point }).ok)) continue
    const said = line[0]!.slice(1) as Point
    const chains = (side: Side) => {
      const seen = new Set<number>()
      return grid.points().flatMap((at) => {
        if (grid.cells[at] !== side || seen.has(at)) return []
        const { stones, liberties } = grid.group(at)
        for (const stone of stones) seen.add(stone)
        return [{ stones, liberties }]
      })
    }
    const [mine, theirs] = [chains(me), chains(foe)]
    const goals: { aim: Aim; marks: number[]; near: number[] }[] = []
    for (const { stones, liberties } of theirs)
      if (after.grid.cells[stones[0]!] !== foe || after.grid.group(stones[0]!).liberties.size === 1)
        goals.push({ aim: 'catch', marks: [stones[0]!], near: [...stones, ...liberties] })
    for (const [i, one] of mine.entries())
      for (const two of mine.slice(i + 1))
        if (after.grid.cells[one.stones[0]!] === me && after.grid.group(one.stones[0]!).stones.includes(two.stones[0]!))
          goals.push({ aim: 'join', marks: [one.stones[0]!, two.stones[0]!], near: [] })
    for (const { stones, liberties } of mine)
      if (liberties.size <= 2 && after.grid.cells[stones[0]!] === me)
        goals.push({ aim: 'save', marks: [stones[0]!], near: [...stones, ...liberties] })
    const played = line.map((move) => board.indexOf(move.slice(1) as Point))
    for (const { aim, marks, near } of goals) {
      const seeds = [...played, ...near].map((at) => grid.coords(at))
      const area = grid.points().filter((at) => {
        const [x, y] = grid.coords(at)
        return seeds.some(([a, b]) => Math.max(Math.abs(a - x), Math.abs(b - y)) <= 1)
      })
      const isAttack = aim !== 'save'
      for (const deep of isAttack ? [1, 2, 3, 4, 5] : [4]) {
        try {
          const solver = new Solver({
            ...{ grid, attacker: isAttack ? me : foe, learner: me, area, budget: BUDGET, keep: [] },
            catches: aim === 'join' ? [] : marks,
            join: aim === 'join' ? marks : [],
          })
          const good = (at: typeof grid, side: Side, left: number) => solver.wins(at, side, left) === isAttack
          if (good(grid, foe, deep)) break
          const firsts = solver.sorted(grid).flatMap((at) => {
            const next = solver.move(grid, at, me)
            return next && good(next, foe, isAttack ? deep - 1 : deep) ? [board.pointOf(at)!] : []
          })
          if (!firsts.length) continue
          found.push({ id: own.id, aim, marks: board.names(marks), deep, firsts, said })
        } catch (error) {
          if (!(error instanceof TooHard)) throw error
        }
        break
      }
    }
  }
  return found
}

const [part = 0, parts = 1] = process.argv.slice(2).map(Number)
const TACTICS = /гонка|обратный|лестница|форма|снятые|соединиться|вброс|сеть|жертва|клин|двойное|нехватка|журавлиное/
const isFit = ({ id, topic, tags }: Collected) =>
  TACTICS.test([topic, ...tags].join(' ')) || /^gokyoshumyosection[5-8]/.test(id)
const list = all.filter(isFit).filter((_, i) => i % parts === part)
const OUT = `.work/senseis-tesuji-${part}.jsonl`
writeFileSync(OUT, '')
let total = 0
for (const [i, own] of list.entries()) {
  const found = check(own)
  if (found.length) total++
  appendFileSync(OUT, found.map((one) => `${JSON.stringify(one)}\n`).join(''))
  if (i % 20 === 0) console.log(`${i} из ${list.length}`)
}
console.log(`часть ${part}: задач ${list.length}, с доказанной целью ${total}`)
