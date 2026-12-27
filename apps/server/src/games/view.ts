// Партия глазами того, кто спросил.
import { type Color } from '@tropa/go'
import type { GameBrief, GameClock, GameView, Seat } from '@tropa/protocol'
import type { Player, PlayerKey } from '../accounts/player.ts'
import { patience } from './clock.ts'
import { canUndo } from './rules.ts'
import { CLOCKS, type GameState, turnOf } from './state.ts'

/** Кто сейчас смотрит на партию. */
export interface Presence {
  isHere(color: Color): boolean
  readonly hostIsHere: boolean
  readonly watchers: number
}

/** Ключ того, кто удалил аккаунт. */
export const GONE = 'x'
export const isUser = (who: PlayerKey): boolean => who.startsWith('u')

export function sideOf({ seats }: GameState, keys: PlayerKey[]): Color | null {
  if (seats.B && keys.includes(seats.B.who)) return 'B'
  return seats.W && keys.includes(seats.W.who) ? 'W' : null
}
export const isHost = ({ host }: GameState, keys: PlayerKey[]): boolean => keys.includes(host.who)

function seat({ who, name, face }: Player, on: boolean): Seat {
  return { name, face, kind: who === GONE ? 'gone' : isUser(who) ? 'user' : 'guest', on }
}

function clockOf({ left, clock, run, since }: GameState): GameClock | null {
  const terms = CLOCKS[clock]
  if (!left || !terms || clock === 'none') return null
  return { kind: clock, inc: terms.inc, B: left.B, W: left.W, run, since, now: Date.now() }
}

let version = 0
/**
 * Опоздавший ответ не затрёт на экране более новый. Номер берём от времени, а не считаем с запуска:
 * ответы и поток одному человеку в облаке приходят от разных копий сервера.
 */
const nextVersion = () => (version = Math.max(version + 1, Date.now() * 100))

export function viewGame(game: GameState, keys: PlayerKey[], room?: Presence): GameView {
  const you = sideOf(game, keys)
  const mine = isHost(game, keys)
  const waits = game.phase === 'wait'
  const player = (color: Color) => {
    const sitting = game.seats[color]
    return sitting && seat(sitting, room?.isHere(color) ?? false)
  }
  return {
    v: nextVersion(),
    id: game.id,
    n: game.n,
    komi: game.komi,
    counting: game.counting ?? 'area',
    handicap: game.handicap,
    color: game.color,
    setup: game.setup,
    moves: game.moves.map(([c, p]) => ({ c, p })),
    phase: game.phase,
    turn: turnOf(game),
    players: { B: player('B'), W: player('W') },
    host: seat(game.host, room?.hostIsHere ?? false),
    dead: game.dead,
    marks: game.marks,
    agreed: game.agreed,
    undo: game.undo && { by: game.undo.by, to: game.undo.to },
    canUndo: !!you && canUndo(game, you),
    clock: clockOf(game),
    result: game.result,
    // Разговор видят только игроки.
    talk: you ? game.talk : [],
    next: game.next,
    watching: room?.watchers ?? 0,
    started: game.started,
    ended: game.ended,
    you,
    mine,
    free: waits && !mine && (!game.reserved || keys.includes(game.reserved)),
    again: waits && !!game.reserved,
  }
}

export function briefGame(game: GameState, keys: PlayerKey[], room?: Presence): GameBrief {
  const { id, n, komi, counting, handicap, color, phase, you, mine, again, turn, moves, players, host } =
    viewGame(game, keys, room)
  const clock = game.clock
  return {
    id,
    n,
    komi,
    counting,
    handicap,
    color,
    clock,
    left: patience(game, Date.now()),
    phase,
    you,
    mine,
    again,
    turn,
    len: moves.length,
    players,
    host,
  }
}
