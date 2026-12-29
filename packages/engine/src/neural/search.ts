// Выбор хода локальной сетью KataGo b10c128: доля замечаемых ходов и чтение ответа соперника для мастеров.
import { EMPTY, type Grid, NOWHERE, otherSide, type Side } from '@tropa/go'
import { isEye } from '../search/playout.ts'
import { appeal } from '../search/taste.ts'
import type { Surroundings, Thought } from '../search/think.ts'
import type { Random, Style } from '../types.ts'
import { evaluateBoard } from './forward.ts'
import { loadNeuralModel, type NeuralModel } from './weights.ts'

interface MoveEntry {
  move: number
  raw: number
  styled: number
  prior: number
  win: number
}

function checkLegal(grid: Grid, idx: number, side: Side): 'ok' | 'self-atari' | null {
  const next = grid.copy()
  const taken = next.play(idx, side)
  if (taken < 0) return null
  if (taken === 0 && next.liberties(idx, 2) === 1 && next.group(idx).stones.length >= 2) return 'self-atari'
  return 'ok'
}

/** Лёгкий оттенок характера в дебюте выбирает между близкими по силе ходами сети. */
function openingTaste(grid: Grid, idx: number, side: Side, style: Style): number {
  if (grid.moves > grid.size * 1.4) return 0
  return 0.05 * appeal(grid, idx, side, style)
}

function rootCandidates(
  model: NeuralModel,
  grid: Grid,
  side: Side,
  komi: number,
  style: Style | null,
  random: Random,
): { moves: MoveEntry[]; win: number; lead: number } {
  const { size } = grid
  const area = size * size
  const { logits, win, lead } = evaluateBoard(model, grid, side, komi, (random() * 8) | 0)
  const safe: MoveEntry[] = []
  const risky: MoveEntry[] = []
  let maxRaw = -1e30

  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const idx = grid.index(x, y)
      if (grid.cells[idx] !== EMPTY || idx === grid.ko || isEye(grid, idx, side)) continue
      const status = checkLegal(grid, idx, side)
      if (!status) continue
      const raw = logits[y * size + x]!
      const styled = style ? raw + openingTaste(grid, idx, side, style) : raw
      if (raw > maxRaw) maxRaw = raw
      const entry: MoveEntry = { move: idx, raw, styled, prior: 0, win }
      if (status === 'ok') safe.push(entry)
      else risky.push(entry)
    }

  const passLogit = logits[area]!
  if (!safe.length && (grid.passes > 0 || !risky.length || passLogit > maxRaw - 2))
    return { moves: [], win, lead }
  if (grid.passes > 0 && passLogit >= maxRaw) return { moves: [], win, lead }

  const moves = safe.length ? safe : risky
  let sum = 0
  for (const item of moves) {
    item.prior = Math.exp(item.raw - maxRaw)
    sum += item.prior
  }
  for (const item of moves) item.prior /= sum
  moves.sort((a, b) => b.prior - a.prior)
  return { moves, win, lead }
}

/**
 * Доля замечаемых ходов на доске (1 − blur): из случайного подмножества возможных ходов
 * берётся лучший по оценке сети. На большой доске охват растёт чуть медленнее площади.
 */
function pickBySight(moves: MoveEntry[], blur: number, size: number, random: Random): MoveEntry {
  if (blur <= 0 || moves.length <= 1) return moves[0]!
  const sight = Math.max(0.04, Math.min(1, 1 - blur))
  const obvious = 0.96 - sight * 0.25
  if (moves[0]!.prior >= obvious) return moves[0]!
  const scaled = moves.length * (9 / size) ** 0.25
  const seen = Math.max(1, Math.min(moves.length, Math.round(sight * scaled)))
  if (seen >= moves.length) return moves[0]!
  const pool = moves.slice()
  for (let i = 0; i < seen; i++) {
    const j = i + ((random() * (pool.length - i)) | 0)
    const picked = pool[j]!
    pool[j] = pool[i]!
    pool[i] = picked
  }
  return pool.slice(0, seen).reduce((best, item) => (item.styled > best.styled ? item : best))
}

function scoreMove(prior: number, win: number, lead: number): number {
  const clamped = Math.max(-15, Math.min(15, lead))
  return 0.22 * Math.log(prior + 1e-6) + 2.4 * win + 0.025 * clamped
}

export async function neuralThink(
  grid: Grid,
  side: Side,
  { komi, style, ms }: { komi: number; style: Style; ms: number },
  world: Surroundings,
  signal?: AbortSignal,
): Promise<Thought> {
  const model = await loadNeuralModel()
  signal?.throwIfAborted()
  const { random, now, slice, breathe } = world
  const start = now()
  let rested = start
  const { moves, win: rootWin } = rootCandidates(model, grid, side, komi, style, random)
  if (!moves.length) return { move: NOWHERE, win: rootWin, visits: 1, candidates: [] }

  let evaluations = 1
  if (style.visits > 1 && moves.length > 1) {
    const deep = style.visits >= 6
    const branches = Math.min(deep ? 3 : style.visits - 1, moves.length)
    const checked: { item: MoveEntry; score: number }[] = []
    for (let i = 0; i < branches && now() - start < ms; i++) {
      if (now() - rested > slice) {
        await breathe()
        signal?.throwIfAborted()
        rested = now()
      }
      const item = moves[i]!
      const next = grid.copy()
      next.play(item.move, side)
      const foe = otherSide(side)
      const reply = rootCandidates(model, next, foe, komi, null, random)
      evaluations++
      let myWin = 1 - reply.win
      let myLead = -reply.lead
      if (deep && reply.moves[0] && now() - start < ms) {
        const afterReply = next.copy()
        afterReply.play(reply.moves[0].move, foe)
        const ours = evaluateBoard(model, afterReply, side, komi, (random() * 8) | 0)
        evaluations++
        myWin = 0.4 * myWin + 0.6 * ours.win
        myLead = 0.4 * myLead + 0.6 * ours.lead
      }
      item.win = myWin
      checked.push({ item, score: scoreMove(item.prior, myWin, myLead) })
    }
    if (checked.length > 0) {
      checked.sort((a, b) => b.score - a.score)
      const best = checked[0]!.item
      return {
        move: best.move,
        win: best.win,
        visits: evaluations,
        candidates: checked.slice(0, 5).map(({ item }, rank) => ({
          move: item.move,
          visits: Math.max(1, Math.round(item.prior * 100) + (branches - rank) * 10),
          win: item.win,
        })),
      }
    }
  }

  const chosen = pickBySight(moves, style.blur ?? 0, grid.size, random)
  return {
    move: chosen.move,
    win: rootWin,
    visits: 1,
    candidates: moves.slice(0, 5).map((item) => ({
      move: item.move,
      visits: Math.max(1, Math.round(item.prior * 100)),
      win: rootWin,
    })),
  }
}
