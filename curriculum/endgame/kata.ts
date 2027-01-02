// KataGo для конца партии: расставленные камни, счёт по территории, цена каждого хода.
import { spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import type { Color, Point } from '../../packages/go/src/index.ts'
import { gtpOf, MODEL, pointOf } from '../../packages/engine/check/katago.ts'

export interface Stones {
  size: number
  black: readonly Point[]
  white: readonly Point[]
}
export interface Seen {
  /** На сколько впереди чёрные: территория и пленники, снятые после расстановки. */
  lead: number
  /** Чей каждый пункт по строкам: 1 чёрных, −1 белых. */
  own: number[]
  infos: { point: Point | null; lead: number; visits: number; pv: (Point | null)[] }[]
}
type Moves = readonly [Color, Point | null][]

export function start() {
  const child = spawn(MODEL.replace(/model\.bin\.gz$/, 'bin/katago'), ['analysis', '-config', '.work/rank.cfg', '-model', MODEL], { stdio: ['pipe', 'pipe', 'ignore'] })
  process.on('exit', () => child.kill())
  const waiting = new Map<string, (seen: Seen) => void>()
  createInterface({ input: child.stdout }).on('line', (line) => {
    const { id, error, ownership, moveInfos, rootInfo } = JSON.parse(line)
    if (error) throw new Error(`KataGo: ${error}`)
    const read = waiting.get(id)
    waiting.delete(id)
    const size = Math.sqrt(ownership.length)
    read?.({
      lead: rootInfo.scoreLead,
      own: ownership,
      infos: moveInfos.map((one: { move: string; scoreLead: number; visits: number; pv: string[] }) => ({
        point: pointOf(one.move, size),
        lead: one.scoreLead,
        visits: one.visits,
        pv: one.pv.map((move) => pointOf(move, size)),
      })),
    })
  })
  let last = 0
  /** only: первым ходом только сюда. */
  return ({ size, black, white }: Stones, first: Color, moves: Moves, visits: number, komi = 0, only?: readonly Point[]) =>
    new Promise<Seen>((done) => {
      const id = String(++last)
      waiting.set(id, done)
      child.stdin.write(`${JSON.stringify({
        ...{ id, boardXSize: size, boardYSize: size, komi, initialPlayer: first },
        initialStones: [...black.map((point) => ['B', gtpOf(point, size)]), ...white.map((point) => ['W', gtpOf(point, size)])],
        moves: moves.map(([color, point]) => [color, gtpOf(point, size)]),
        rules: 'japanese',
        ...{ maxVisits: visits, includeOwnership: true },
        ...(only && { allowMoves: [{ player: first, moves: only.map((point) => gtpOf(point, size)), untilDepth: 1 }] }),
      })}\n`)
    })
}
