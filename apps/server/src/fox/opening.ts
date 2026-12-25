// Партия Fox целиком: так она приходит в начале и после обрыва.
import { type Board, type Color, handicapPoints, otherColor, type Point, pointAt, replay } from '@tropa/go'
import type { FoxClock, FoxGame, FoxPlayer, FoxTime, WireMove } from '@tropa/protocol'
import { cleanLine } from '../clean.ts'
import { readTime } from './clock.ts'
import { GAME } from './names.ts'
import type { Fields, Message } from './wire.ts'

/** Комната, в которой идёт партия. */
export interface Room {
  service: number
  server: number
  id: number
  made: number
}
export const isSameRoom = (a: Room, b: Room): boolean =>
  a.server === b.server && a.id === b.id && a.made === b.made
export const roomFields = ({ service, server, id, made }: Room): Fields => ({
  1: service,
  2: server,
  3: id,
  4: made,
})
const readRoom = (from: Message, [service, server, id, made]: readonly [number, number, number, number]) => ({
  service: from.number(service),
  server: from.number(server),
  id: from.number(id),
  made: from.number(made),
})

/** В каком поле какого сообщения названа комната. */
const ROOM_FIELD: Partial<Record<number, number>> = {
  [GAME.clock]: 7,
  [GAME.clockAgain]: 3,
  [GAME.beat]: 4,
  [GAME.move]: 3,
  [GAME.moved]: 12,
  [GAME.pass]: 2,
  [GAME.passed]: 7,
  [GAME.undo]: 2,
  [GAME.undoAsked]: 3,
  [GAME.undoReply]: 2,
  [GAME.undoReplied]: 2,
  [GAME.undone]: 5,
  [GAME.draw]: 2,
  [GAME.drawAsked]: 3,
  [GAME.drawReply]: 2,
  [GAME.drawReplied]: 2,
  [GAME.paused]: 5,
  [GAME.resumed]: 4,
  [GAME.count]: 2,
  [GAME.counted]: 10,
  [GAME.answer]: 2,
  [GAME.answered]: 3,
  [GAME.resign]: 2,
  [GAME.end]: 13,
  [GAME.endOld]: 13,
  [GAME.result]: 18,
  [GAME.gone]: 4,
  [GAME.back]: 2,
}
/** О какой партии речь. null: не сказано. */
export function roomOf(id: number, message: Message): Room | null {
  const field = ROOM_FIELD[id]
  return field && message.has(field) ? readRoom(message.one(field), [1, 2, 3, 4]) : null
}

export interface Opening {
  room: Room
  rule: Message
  users: Message[]
  moves: Message[]
  /** Номер последнего события: по нему видно, что мы ничего не пропустили. */
  step: number
  chess: string
  started: number
}
export const readStart = (from: Message): Opening => ({
  room: from.has(26) ? readRoom(from.one(26), [1, 2, 3, 4]) : readRoom(from, [11, 12, 6, 7]),
  rule: from.one(1),
  users: from.all(9),
  moves: [],
  step: 0,
  chess: from.text(8) || from.id(3),
  started: from.number(13) || from.number(7),
})
export const readSnapshot = (from: Message): Opening => ({
  room: from.has(32) ? readRoom(from.one(32), [1, 2, 3, 4]) : readRoom(from, [12, 13, 7, 10]),
  rule: from.one(2),
  users: from.all(3),
  moves: from.all(4),
  step: from.one(5).number(1),
  chess: from.text(11) || from.id(9),
  started: from.number(22) || from.number(10),
})

export const colorIn = (number: number): Color | null => (number === 1 ? 'B' : number === 2 ? 'W' : null)
export function readPoint(from: Message, x: number, y: number, size: number): Point {
  const [column, row] = [from.number(x), from.number(y)]
  if (column >= size || row >= size) throw new Error('Fox назвал пункт за краем доски')
  return pointAt(column, row)
}

const MOVE = 1
const PASS = 2
const HANDICAP = 3
function readMoves(moves: readonly Message[], size: number): WireMove[] {
  return moves.flatMap((one): WireMove[] => {
    const kind = one.number(1)
    const color = colorIn(one.number(4))
    if (!color || (kind !== MOVE && kind !== PASS)) return []
    return [{ c: color, p: kind === PASS ? null : readPoint(one, 2, 3, size) }]
  })
}

/** При трёх камнях форы Fox оставляет свободным правый нижний угол. */
const FOX_THREE: Point[] = ['pd', 'dp', 'dd']
function readHandicap(moves: readonly Message[], size: number, handicap: number): Point[] {
  if (handicap < 2) return []
  const given = moves.filter((one) => one.number(1) === HANDICAP).map((one) => readPoint(one, 2, 3, size))
  if (given.length === handicap) return given
  return size === 19 && handicap === 3 ? FOX_THREE : handicapPoints(size, handicap)
}

const NO_TIME: FoxTime = { main: 0, periods: 0, byo: 0 }
const JAPANESE = 2
/** Столько ходов нужно, чтобы партия засчиталась, если Fox не сказал иначе. */
const VALID = 11

export interface Seats {
  B: number
  W: number
}
/** Партия глазами игрока uid. */
export function openGame(opening: Opening, uid: number, now: number): { game: FoxGame; seats: Seats } {
  const { rule, users, moves: raw, room } = opening
  const n = rule.number(1)
  if (!Number.isInteger(n) || n < 2 || n > 19) throw new Error(`Fox прислал доску ${n}×${n}`)
  const handicap = rule.number(3)
  const moves = readMoves(raw, n)
  const last = moves.at(-1)?.c
  const turn = last ? otherColor(last) : handicap > 1 ? 'W' : 'B'
  const players: FoxGame['players'] = { B: nobody(), W: nobody() }
  const clock: FoxClock = { B: NO_TIME, W: NO_TIME, per: rule.number(7), run: turn, since: now, stop: null }
  const seats: Seats = { B: 0, W: 0 }
  for (const user of users) {
    const color = colorIn(user.number(6))
    if (!color) continue
    seats[color] = user.number(1)
    players[color] = readPlayer(user)
    clock[color] = readTime(user, 7, NO_TIME)
  }
  const me = seats.B === uid ? 'B' : seats.W === uid ? 'W' : null
  if (!me) throw new Error('Fox прислал партию, в которой нас нет')
  const started = (opening.started || room.made) * 1000
  const game: FoxGame = {
    id: opening.chess || `${room.server}-${room.id}-${room.made}`,
    n,
    komi: rule.signed(4) / (rule.number(9) === JAPANESE ? 100 : 50),
    handicap,
    setup: { b: readHandicap(raw, n, handicap), w: [] },
    moves,
    turn,
    me,
    players,
    clock,
    phase: 'play',
    busy: null,
    count: null,
    plea: null,
    ask: null,
    away: null,
    paused: false,
    valid: rule.number(28) || VALID,
    result: null,
    started,
    ended: 0,
  }
  return { game, seats }
}
const nobody = (): FoxPlayer => ({ name: '', grade: null, bot: false })
const readPlayer = (user: Message): FoxPlayer => ({
  name: cleanLine(user.text(3) || user.text(19), 40),
  grade: user.has(4) ? user.signed(4) : null,
  bot: user.number(24) > 0 || user.number(38) > 0,
})

/** Доска после всех ходов партии. */
export const boardOf = ({ n, setup, moves }: FoxGame): Board =>
  replay(
    { size: n, black: setup.b, white: setup.w },
    moves.map(({ c, p }) => ({ color: c, point: p })),
  )
