// Партия так, как она лежит в базе. Имена полей менять нельзя: в базе есть старые партии.
import { randomInt } from 'node:crypto'
import { type Color, type Counting, handicapPoints, maxHandicap, otherColor, type Point } from '@tropa/go'
import type { ClockKind, GameResult, Phase, Stones, TalkLine } from '@tropa/protocol'
import type { Player } from '../accounts/player.ts'
import { need } from '../fault.ts'
import type { Untrusted } from '../http/messages.ts'

export interface GameState {
  id: string
  n: number
  komi: number
  /** В старых партиях поля нет: их считали по площади. */
  counting?: Counting
  handicap: number
  /** Цвет хозяина, «?» это жребий. */
  color: Color | '?'
  clock: ClockKind
  created: number
  started: number
  ended: number
  phase: Phase
  setup: Stones
  moves: [Color, Point | null][]
  seats: Record<Color, Player | null>
  host: Player
  /** Для кого держат место, когда играют ещё раз. */
  reserved: string | null
  dead: Point[]
  /** Номер отметок мёртвых: растёт с каждой правкой. */
  marks: number
  agreed: Record<Color, boolean>
  undo: { by: Color; to: number } | null
  /** На каком ходу соперник отказал в возврате. */
  refused: number
  /** С какого хода партию продолжили после подсчёта: пасы до него не считаются. */
  resumed: number
  /** Оставшееся время. null: без часов. */
  left: Record<Color, number> | null
  /** Чьи часы идут и с какого момента. */
  run: Color | null
  since: number
  result: GameResult | null
  talk: TalkLine[]
  prev: string | null
  next: string | null
}

/** Столько ждём хода в партии по дню на ход, а в остальных того, кто бросил её без часов. */
export const DAY = 864e5
export const SIZES = [9, 13, 19]
export const CLOCKS: Record<ClockKind, { main: number; inc: number } | null> = {
  none: null,
  day: { main: DAY, inc: 0 },
  '10+5': { main: 600e3, inc: 5e3 },
  '20+10': { main: 1200e3, inc: 10e3 },
}

export type Terms = Pick<GameState, 'n' | 'komi' | 'counting' | 'handicap' | 'color' | 'clock'>
const COLORS: Record<string, Terms['color']> = {
  black: 'B',
  white: 'W',
  random: '?',
  B: 'B',
  W: 'W',
  '?': '?',
}

/** Условия из запроса: всё, чего не понимаем, отклоняем. */
export function readTerms(terms: Untrusted<Terms>): Terms {
  const { n, komi, counting = 'area', handicap = 0, color = '?', clock = 'none' } = terms
  need(typeof n === 'number' && SIZES.includes(n), 'terms')
  need(typeof komi === 'number' && Number.isInteger(komi * 2) && Math.abs(komi) <= 60, 'terms')
  need(counting === 'area' || counting === 'territory', 'terms')
  need(typeof handicap === 'number' && Number.isInteger(handicap), 'terms')
  need(handicap >= 0 && handicap <= maxHandicap(n), 'terms')
  need(typeof color === 'string' && Object.hasOwn(COLORS, color), 'terms')
  need(typeof clock === 'string' && Object.hasOwn(CLOCKS, clock), 'terms')
  return { n, komi, counting, handicap, color: COLORS[color]!, clock: clock as ClockKind }
}

export interface Opening extends Terms {
  id: string
  host: Player
  now: number
  reserved?: string | null
  prev?: string | null
}

export function createGame({ id, host, now, reserved = null, prev = null, ...terms }: Opening): GameState {
  const clock = CLOCKS[terms.clock]
  const seats: GameState['seats'] = { B: null, W: null }
  if (terms.color !== '?') seats[terms.color] = host
  return {
    id,
    ...terms,
    created: now,
    started: 0,
    ended: 0,
    phase: 'wait',
    setup: { b: handicapPoints(terms.n, terms.handicap), w: [] },
    moves: [],
    seats,
    host,
    reserved,
    dead: [],
    marks: 0,
    agreed: { B: false, W: false },
    undo: null,
    refused: -1,
    resumed: 0,
    left: clock && { B: clock.main, W: clock.main },
    run: null,
    since: 0,
    result: null,
    talk: [],
    prev,
    next: null,
  }
}

export function startGame(game: GameState, second: Player, now: number): void {
  const mine = game.color === '?' ? (randomInt(2) ? 'B' : 'W') : game.color
  game.seats[mine] = game.host
  game.seats[otherColor(mine)] = second
  game.phase = 'play'
  game.started = now
  game.since = now
  if (game.clock === 'day') game.run = turnOf(game)
}

export function finishGame(game: GameState, result: GameResult, now: number): void {
  game.phase = 'end'
  game.result = result
  game.ended = now
  game.run = null
  game.undo = null
}

export function turnOf(game: GameState): Color | null {
  if (game.phase !== 'play') return null
  const last = game.moves.at(-1)
  if (last) return otherColor(last[0])
  return game.handicap > 1 ? 'W' : 'B'
}

const ID_LETTERS = 'abcdefghjkmnpqrstuvwxyz23456789'
export const newId = (): string =>
  Array.from({ length: 10 }, () => ID_LETTERS[randomInt(ID_LETTERS.length)]).join('')
/** Свои номера из 10 знаков, у записей бывают ogs-123 и sgf-…. */
export const isId = (id: unknown): id is string => typeof id === 'string' && /^[a-z0-9-]{4,32}$/.test(id)
