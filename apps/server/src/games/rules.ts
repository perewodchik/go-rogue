// Действия игрока за доской. Здесь нет ни сети, ни базы, только состояние партии и время.
import { type Color, isPoint, otherColor, type Point, type Refusal } from '@tropa/go'
import type { ErrorBody, GameAction } from '@tropa/protocol'
import { Fault, need } from '../fault.ts'
import type { Untrusted } from '../http/messages.ts'
import { checkClock, switchClock } from './clock.ts'
import { boardOf, countGame, suggestDead } from './position.ts'
import { finishGame, type GameState, turnOf } from './state.ts'

/** Действия, о которых знают правила. Разговор и «ещё раз» решает Games. */
type BoardAction = Exclude<GameAction['type'], 'say' | 'again'>
export type ActionRequest = Untrusted<GameAction>
interface Turn {
  game: GameState
  side: Color
  request: ActionRequest
  now: number
}

const nobody = () => ({ B: false, W: false })
const REASONS: Record<Refusal, ErrorBody['why']> = { taken: 'busy', ko: 'ko', suicide: 'dead' }

const inPhase = (game: GameState, ...phases: GameState['phase'][]) =>
  need(phases.includes(game.phase), 'phase', 409)
/** Игрок видел ту же доску, что на сервере. */
const isFresh = ({ game, request }: Turn) => need(request.k === game.moves.length, 'stale', 409)
function readPoint({ game, request }: Turn): Point {
  need(isPoint(request.p, game.n), 'point')
  return request.p
}

function passesInRow(game: GameState): number {
  let count = 0
  for (let i = game.moves.length - 1; i >= game.resumed && !game.moves[i]![1]; i--) count++
  return count
}

function move(turn: Turn): void {
  const { game, side } = turn
  inPhase(game, 'play')
  isFresh(turn)
  need(turnOf(game) === side, 'turn', 409)
  const point = readPoint(turn)
  const refusal = boardOf(game).refusal(side, point)
  need(!refusal, 'illegal', 409, refusal ? { why: REASONS[refusal] } : undefined)
  game.moves.push([side, point])
  game.undo = null
  switchClock(game, turn.now, side)
}

function pass(turn: Turn): void {
  const { game, side } = turn
  inPhase(game, 'play')
  isFresh(turn)
  need(turnOf(game) === side, 'turn', 409)
  game.moves.push([side, null])
  game.undo = null
  switchClock(game, turn.now, side)
  if (passesInRow(game) < 2) return
  game.phase = 'score'
  game.run = null
  game.dead = suggestDead(game)
  game.marks++
  game.agreed = nobody()
}

/** Просьба вернуть свой последний ход. Если соперник уже ответил, уйдут два. */
function askUndo(turn: Turn): void {
  const { game, side } = turn
  inPhase(game, 'play')
  isFresh(turn)
  need(!game.undo, 'undo_wait', 409)
  need(game.refused !== game.moves.length, 'undo_refused', 409)
  const to = game.moves.findLastIndex(([color]) => color === side)
  need(to >= 0, 'undo_none', 409)
  game.undo = { by: side, to }
}

function allowUndo({ game, side, now }: Turn): void {
  inPhase(game, 'play')
  need(game.undo && game.undo.by !== side, 'undo_none', 409)
  game.moves.length = game.undo.to
  game.resumed = Math.min(game.resumed, game.moves.length)
  game.undo = null
  game.refused = -1
  switchClock(game, now)
}

/** Отказ соперника или своё «передумал». */
function refuseUndo({ game, side }: Turn): void {
  inPhase(game, 'play')
  need(game.undo, 'undo_none', 409)
  if (game.undo.by !== side) game.refused = game.moves.length
  game.undo = null
}

function markDead(turn: Turn): void {
  const { game } = turn
  inPhase(game, 'score')
  isFresh(turn)
  const point = readPoint(turn)
  const board = boardOf(game)
  need(board.at(point), 'point')
  const group = board.group(point)
  game.dead = game.dead.includes(point)
    ? game.dead.filter((stone) => !group.includes(stone))
    : [...new Set([...game.dead, ...group])]
  game.marks++
  game.agreed = nobody()
}

function agree(turn: Turn): void {
  const { game, side, now, request } = turn
  inPhase(game, 'score')
  isFresh(turn)
  // Согласие действует только на те отметки, которые человек видел.
  need(request.marks === game.marks, 'stale', 409)
  game.agreed[side] = true
  if (!game.agreed[otherColor(side)]) return
  const count = countGame(game)
  const lead = count.B.all - count.W.all
  const winner = lead > 0 ? 'B' : lead < 0 ? 'W' : null
  finishGame(game, { winner, by: 'score', diff: Math.abs(lead), count }, now)
}

function resume(turn: Turn): void {
  const { game } = turn
  inPhase(game, 'score')
  isFresh(turn)
  game.phase = 'play'
  game.resumed = game.moves.length
  game.dead = []
  game.agreed = nobody()
  switchClock(game, turn.now)
}

function resign({ game, side, now }: Turn): void {
  inPhase(game, 'play', 'score')
  need(game.moves.length > 1, 'early', 409)
  finishGame(game, { winner: otherColor(side), by: 'resign' }, now)
}

function cancel({ game, now }: Turn): void {
  inPhase(game, 'play')
  need(game.moves.length < 2, 'late', 409)
  finishGame(game, { winner: null, by: 'cancel' }, now)
}

const ACTIONS: Record<BoardAction, (turn: Turn) => void> = {
  move,
  pass,
  undo: askUndo,
  'undo-yes': allowUndo,
  'undo-no': refuseUndo,
  dead: markDead,
  agree,
  resume,
  resign,
  cancel,
}

export function act(game: GameState, side: Color, request: ActionRequest, now: number): void {
  if (checkClock(game, now)) throw new Fault('time', 409)
  const { type } = request
  need(typeof type === 'string' && Object.hasOwn(ACTIONS, type), 'type')
  ACTIONS[type as BoardAction]({ game, side, request, now })
}

export const canUndo = (game: GameState, side: Color): boolean =>
  game.phase === 'play' && game.moves.some(([color]) => color === side) && game.refused !== game.moves.length
