// Запись партии SGF. Понимает файлы из Fox, OGS, KGS, Sabaki.
import { coordsOf, isPoint, pointAt } from './point.ts'
import { readNodes, type SgfNode } from './sgf-nodes.ts'
import type { Color, Move, Point, Position } from './types.ts'

/** Разряд из записи. Незнакомый остаётся текстом. */
export type Rank = { grade: 'dan' | 'kyu'; level: number } | string
export interface SgfPlayer {
  name: string
  rank: Rank
}
export type SgfResult =
  | { winner: null }
  | { winner: Color; by: 'resign' | 'time' | 'unknown' }
  | { winner: Color; by: 'score'; diff: number }

export interface SgfRecord {
  setup: Position
  komi: number | null
  moves: Move[]
  players: Record<Color, SgfPlayer>
  date: string
  /** null: в записи не сказано. */
  result: SgfResult | null
}

export type SgfProblem = 'not-sgf' | 'size' | 'no-moves'
export class SgfError extends Error {
  readonly problem: SgfProblem
  constructor(problem: SgfProblem) {
    super(problem)
    this.problem = problem
  }
}

export function parseSgf(text: string): SgfRecord {
  const nodes = readNodes(text)
  const root = nodes[0]
  if (!root) throw new SgfError('not-sgf')
  const size = readSize(root)
  const moves = nodes.flatMap((node) => readMoves(node, size))
  if (!moves.length && !root['AB']) throw new SgfError('no-moves')
  const text1 = (name: string) => (root[name]?.[0] ?? '').trim()
  return {
    setup: { size, black: spread(root['AB'], size), white: spread(root['AW'], size) },
    komi: readKomi(text1('KM')),
    moves,
    players: {
      B: { name: text1('PB'), rank: readRank(text1('BR')) },
      W: { name: text1('PW'), rank: readRank(text1('WR')) },
    },
    date: text1('DT').slice(0, 10),
    result: readResult(text1('RE')),
  }
}

function readSize(root: SgfNode): number {
  const text = root['SZ']?.[0] || '19'
  const size = parseInt(text, 10)
  if (!(size >= 2 && size <= 19) || text.includes(':')) throw new SgfError('size')
  return size
}

function readMoves(node: SgfNode, size: number): Move[] {
  return (['B', 'W'] as const).flatMap((color) => {
    const values = node[color]
    if (!values) return []
    return [{ color, point: isPoint(values[0], size) ? values[0] : null }]
  })
}

/** Список пунктов, где «aa:cc» значит прямоугольник. */
function spread(values: string[] | undefined, size: number): Point[] {
  return (values ?? []).flatMap((value) => {
    const [from, to] = value.split(':')
    if (value.length !== 5 || !isPoint(from, 19) || !isPoint(to, 19))
      return isPoint(value, size) ? [value] : []
    const [x0, y0] = coordsOf(from)
    const [x1, y1] = coordsOf(to)
    const points: Point[] = []
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) points.push(pointAt(x, y))
    return points.filter((point) => isPoint(point, size))
  })
}

function readKomi(text: string): number | null {
  const komi = parseFloat(text.replace(',', '.'))
  if (Number.isNaN(komi)) return null
  return Math.abs(komi) >= 100 ? komi / 100 : komi // Fox пишет 650 вместо 6,5
}

function readRank(text: string): Rank {
  const found = /^(\d+)\s*(段|[级級]|[dkDK])/.exec(text)
  if (!found) return text
  return { grade: /[段dD]/.test(found[2]!) ? 'dan' : 'kyu', level: Number(found[1]) }
}

function readResult(text: string): SgfResult | null {
  const found = /^([BW])\+(.*)$/i.exec(text)
  if (!found) return /^(0|draw|jigo)/i.test(text) ? { winner: null } : null
  const winner = found[1]!.toUpperCase() as Color
  const how = found[2]!.trim()
  if (/^r/i.test(how)) return { winner, by: 'resign' }
  if (/^t/i.test(how)) return { winner, by: 'time' }
  const diff = parseFloat(how)
  return Number.isNaN(diff) ? { winner, by: 'unknown' } : { winner, by: 'score', diff }
}
