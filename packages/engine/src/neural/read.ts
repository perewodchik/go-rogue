// Чтение позиции для разбора: чья земля, кто впереди и какие ходы сеть считает лучшими.
import { BLACK, EMPTY, type Grid, otherSide, type Side } from '@tropa/go'
import { judge, ownershipOf } from '../judge.ts'
import { isEye } from '../search/playout.ts'
import type { Surroundings } from '../search/think.ts'
import { evaluateBoard, type NeuralOutput } from './forward.ts'
import { loadNeuralModel, type NeuralModel } from './weights.ts'

export interface ReadTerms {
  komi: number
  /** Сколько ходов сравнить. 0: только земля и счёт. */
  width: number
  /** Искать ходы только здесь: на вырезке из доски остального не видно. */
  only?: ReadonlySet<number>
  /** Один взгляд сети вместо двух: вдвое быстрее, но грубее. Для графика по всей партии. */
  isQuick?: boolean | undefined
}
export interface GridReading {
  /** На сколько очков впереди чёрные вместе с коми. */
  lead: number
  /** Шанс чёрных. */
  win: number
  /** Чей пункт в конце, от −1 (белые) до 1 (чёрные), по строкам доски. */
  owner: Float32Array
  /** Лучший первым. lost: на сколько очков он хуже лучшего. */
  moves: { move: number; lost: number }[]
}

/** Меньше этой доски сеть не учили: там надёжнее доиграть много раз. */
const LEAST = 7
const PLAYOUTS = 400
/** Два поворота доски: ошибка малой сети в среднем меньше. */
const TURNS = [0, 7]
/** Ход, о котором сеть почти не думает, в сравнение не берём. */
const FAINT = 0.03
/** Один взгляд на ответ неточен, поэтому первое впечатление сети тоже имеет вес, в очках. */
const TRUST = 0.6

export async function readGrid(
  grid: Grid,
  side: Side,
  terms: ReadTerms,
  world: Surroundings,
  signal?: AbortSignal,
): Promise<GridReading> {
  const { komi, width } = terms
  if (grid.size < LEAST) return playedOut(grid, side, komi, world)
  const model = await loadNeuralModel()
  signal?.throwIfAborted()
  const looks: NeuralOutput[] = []
  for (const turn of terms.isQuick ? TURNS.slice(0, 1) : TURNS) {
    looks.push(evaluateBoard(model, grid, side, komi, turn))
    await world.breathe()
    signal?.throwIfAborted()
  }
  const sign = side === BLACK ? 1 : -1
  const mean = (of: (look: NeuralOutput) => number) =>
    looks.reduce((sum, look) => sum + of(look), 0) / looks.length
  const win = mean((look) => look.win)
  return {
    lead: sign * mean((look) => look.lead),
    win: side === BLACK ? win : 1 - win,
    owner: looks[0]!.ownership.map((_, at) => sign * mean((look) => look.ownership[at]!)),
    moves: width ? await compare(model, grid, side, looks, terms, world, signal) : [],
  }
}

function playedOut(grid: Grid, side: Side, komi: number, { random }: Surroundings): GridReading {
  const owner = ownershipOf(grid, side, PLAYOUTS, random)
  const { black, white } = judge(grid, side, PLAYOUTS, random)
  const lead = black - white - komi
  const shares = Float32Array.from(grid.points(), (at) => owner[at]!)
  return { lead, win: lead > 0 ? 1 : lead < 0 ? 0 : 0.5, owner: shares, moves: [] }
}

/** Ставит каждый заметный ход и смотрит, сколько очков после него. */
async function compare(
  model: NeuralModel,
  grid: Grid,
  side: Side,
  looks: NeuralOutput[],
  { komi, width, only }: ReadTerms,
  { breathe }: Surroundings,
  signal?: AbortSignal,
): Promise<GridReading['moves']> {
  const tried: { move: number; lead: number; worth: number }[] = []
  for (const { move, share } of noticed(grid, side, looks, only).slice(0, width)) {
    const next = grid.copy()
    next.play(move, side)
    const lead = -evaluateBoard(model, next, otherSide(side), komi, TURNS[0]!).lead
    tried.push({ move, lead, worth: lead + TRUST * Math.log(share) })
    await breathe()
    signal?.throwIfAborted()
  }
  tried.sort((a, b) => b.worth - a.worth)
  return tried.map(({ move, lead }) => ({ move, lost: Math.max(0, tried[0]!.lead - lead) }))
}

/** Ходы, на которые сеть обратила внимание. Пусто: лучше пасовать. */
function noticed(grid: Grid, side: Side, looks: NeuralOutput[], only?: ReadonlySet<number>) {
  const { size } = grid
  const worth = (at: number) => looks.reduce((sum, { logits }) => sum + logits[at]!, 0) / looks.length
  const found = grid.points().flatMap((move, at) => {
    if (grid.cells[move] !== EMPTY || (only && !only.has(move)) || isEye(grid, move, side)) return []
    return grid.copy().play(move, side) < 0 ? [] : [{ move, worth: worth(at) }]
  })
  found.sort((a, b) => b.worth - a.worth)
  const best = found[0]?.worth ?? -Infinity
  // На вырезке сеть охотнее ушла бы в пустой угол, которого не видно. Пас там ни о чём не говорит.
  if (!only && worth(size * size) > best) return []
  return found
    .map(({ move, worth }) => ({ move, share: Math.exp(worth - best) }))
    .filter(({ share }) => share >= FAINT)
}
