// Чтение позиции для разбора: чья земля, кто впереди и какие ходы сеть считает лучшими.
import { BLACK, EMPTY, type Grid, lastLiberty, NOWHERE, type Side } from '@tropa/go'
import { judge, ownershipOf } from '../judge.ts'
import { isEye } from '../search/playout.ts'
import type { Surroundings } from '../search/think.ts'
import { explore, type Glance, type Sight } from './explore.ts'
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
const FAINT = 0.004
/** Внимание к группе в атари: не меньше этой доли от лучшего хода. */
const URGENT = 0.1
/** Сколько думать над лучшими ходами. */
const EFFORT = { looks: 48, ms: 2200, least: 8 }
/** Сколько позиций помнить. */
const REMEMBERED = 1500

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

const glances = new Map<string, Glance>()
/** Глаза перебора. Виденное второй раз не считаем: после хода половина перебора уже готова. */
function sightOf(model: NeuralModel, komi: number, only?: ReadonlySet<number>): Sight {
  const terms = [komi, [...(only ?? [])]].join()
  return {
    asked: 0,
    look(grid, side) {
      const key = [terms, grid.size, side, grid.ko, grid.passes, grid.last, grid.cells].join('/')
      const known = glances.get(key)
      if (known) return known
      this.asked++
      const seen = evaluateBoard(model, grid, side, komi, TURNS[0]!)
      const glance = { lead: seen.lead, win: seen.win, moves: noticed(grid, side, [seen], only) }
      if (glances.size >= REMEMBERED) glances.delete(glances.keys().next().value!)
      glances.set(key, glance)
      return glance
    },
  }
}

/** Лучшие ходы после перебора и на сколько очков каждый хуже первого. */
async function compare(
  model: NeuralModel,
  grid: Grid,
  side: Side,
  looks: NeuralOutput[],
  { komi, width, only }: ReadTerms,
  world: Surroundings,
  signal?: AbortSignal,
): Promise<GridReading['moves']> {
  const mean = (of: (look: NeuralOutput) => number) =>
    looks.reduce((sum, look) => sum + of(look), 0) / looks.length
  const moves = noticed(grid, side, looks, only)
  const glance = { lead: mean((look) => look.lead), win: mean((look) => look.win), moves }
  const tried = await explore(grid, side, glance, sightOf(model, komi, only), EFFORT, world, signal)
  return tried.slice(0, width).map(({ move, lead }) => ({ move, lost: Math.max(0, tried[0]!.lead - lead) }))
}

/** Ходы, на которые стоит посмотреть, и пас. На вырезке паса нет: он ни о чём там не говорит. */
function noticed(grid: Grid, side: Side, looks: NeuralOutput[], only?: ReadonlySet<number>) {
  if (grid.passes >= 2) return []
  const { size } = grid
  const worth = (at: number) => looks.reduce((sum, { logits }) => sum + logits[at]!, 0) / looks.length
  const urgent = urgentMoves(grid)
  const found = grid.points().flatMap((move, at) => {
    if (grid.cells[move] !== EMPTY || (only && !only.has(move)) || isEye(grid, move, side)) return []
    return grid.copy().play(move, side) < 0 ? [] : [{ move, worth: worth(at) }]
  })
  if (!only) found.push({ move: NOWHERE, worth: worth(size * size) })
  const best = Math.max(...found.map((item) => item.worth))
  return found
    .map(({ move, worth }) => ({
      move,
      share: Math.max(Math.exp(worth - best), urgent.has(move) ? URGENT : 0),
    }))
    .filter(({ share }) => share >= FAINT)
    .sort((a, b) => b.share - a.share)
}

/** Последнее дыхание любой группы: здесь её снимают или спасают. Малая сеть это порой не замечает. */
function urgentMoves(grid: Grid): Set<number> {
  const found = new Set<number>()
  for (const point of grid.points())
    if (grid.cells[point] !== EMPTY && grid.liberties(point, 2) === 1) found.add(lastLiberty())
  return found
}
