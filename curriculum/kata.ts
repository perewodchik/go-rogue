// KataGo для поиска позиций: ходы, счёт, кому достанется каждый пункт.
import { spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import type { Color, Point } from '../packages/go/src/index.ts'
import { gtpOf, MODEL, pointOf } from '../packages/engine/check/katago.ts'

export type Moves = [Color, Point | null][]
export interface Seen {
  lead: number
  own: number[]
  policy: number[]
  infos: { point: Point | null; lead: number; visits: number; pv: string[] }[]
}

export function start(model: string, SIZE = 19) {
  const child = spawn(MODEL.replace(/model\.bin\.gz$/, 'bin/katago'), ['analysis', '-config', '.work/rank.cfg', '-model', model], { stdio: ['pipe', 'pipe', 'ignore'] })
  process.on('exit', () => child.kill())
  const waiting = new Map<string, (seen: Seen) => void>()
  createInterface({ input: child.stdout }).on('line', (line) => {
    const { id, error, policy, ownership, moveInfos, rootInfo } = JSON.parse(line)
    if (error) throw new Error(`KataGo: ${error}`)
    waiting.get(id)?.({
      lead: rootInfo.scoreLead,
      own: ownership ?? [],
      policy,
      infos: moveInfos.map((one: { move: string; scoreLead: number; visits: number; pv: string[] }) => ({ point: pointOf(one.move, SIZE), lead: one.scoreLead, visits: one.visits, pv: one.pv })),
    })
    waiting.delete(id)
  })
  let last = 0
  /** avoid: куда не ходить тому, чей ход: так видно, чего стоит не ответить. */
  return (moves: Moves, visits: number, profile?: string, avoid?: Point[]) =>
    new Promise<Seen>((done) => {
      const id = String(++last)
      waiting.set(id, done)
      child.stdin.write(`${JSON.stringify({
        id, boardXSize: SIZE, boardYSize: SIZE, komi: 6.5, initialPlayer: 'B',
        moves: moves.map(([color, point]) => [color, gtpOf(point, SIZE)]),
        rules: { ko: 'SIMPLE', scoring: 'AREA', tax: 'NONE', suicide: false, whiteHandicapBonus: '0' },
        maxVisits: visits, includePolicy: true, includeOwnership: !profile,
        ...(avoid && { avoidMoves: [{ player: moves.at(-1)![0] === 'B' ? 'W' : 'B', moves: avoid.map((point) => gtpOf(point, SIZE)), untilDepth: 1 }] }),
        ...(profile && { overrideSettings: { humanSLProfile: profile, ignorePreRootHistory: false } }),
      })}\n`)
    })
}
