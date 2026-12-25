// Партия на Fox: что пришло от них, что можно отправить. Ход сделан, только когда Fox его вернул.
import { type Board, type Color, isPoint, otherColor, type Point } from '@tropa/go'
import type { FoxGame, FoxResult } from '@tropa/protocol'
import { need } from '../fault.ts'
import { holdClock, restart, setTime } from './clock.ts'
import { readCount, readResult } from './ending.ts'
import { GAME, OUT_OF_STEP } from './names.ts'
import {
  boardOf,
  colorIn,
  isSameRoom,
  openGame,
  type Opening,
  readPoint,
  type Room,
  roomFields,
  roomOf,
  type Seats,
} from './opening.ts'
import { Pleas } from './Pleas.ts'
import type { Fields, Message } from './wire.ts'

type Send = (id: number, fields: Fields) => void
type Handler = (message: Message, now: number) => void

/** Партия на той стороне закончена. */
const ENDED = 5
/** На какой вопрос отвечает 304 и о чём говорит 306. */
const ASKED_TO_COUNT = 1
const COUNT_RESULT = 2

export class FoxTable {
  readonly room: Room
  game: FoxGame
  /** На доске не то, что у Fox: нужна партия целиком. */
  isStale = false
  /** Когда отправили то, на что ещё ждём ответа. */
  sentAt = 0
  private seats: Seats
  private board: Board
  private step: number
  private answered: boolean | null = null
  private readonly uid: number
  /** Просьбы вернуть ход и о ничьей. */
  readonly pleas: Pleas
  private readonly send: Send

  constructor(opening: Opening, uid: number, send: Send) {
    const { game, seats } = openGame(opening, uid, Date.now())
    this.room = opening.room
    this.uid = uid
    this.send = send
    this.game = game
    this.seats = seats
    this.board = boardOf(game)
    this.step = opening.step
    this.pleas = new Pleas({
      uid,
      room: opening.room,
      game: () => this.game,
      step: () => this.step,
      tell: (busy, id, fields) => this.tell(busy, id, fields),
      hearReply: (reply) => this.hearReply(reply),
    })
  }
  get isOver(): boolean {
    return this.game.phase === 'end'
  }

  // Что говорит Fox

  /** Партия целиком. isAsked: мы просили её сами, потому что запутались. */
  restore(opening: Opening, snapshot: Message, isAsked = false): void {
    if (this.isOver) return
    // Снимок начала партии приходит и после первого хода: он уже устарел.
    if (!isAsked && (opening.step < this.step || (opening.step === this.step && this.game.busy))) return
    const now = Date.now()
    const { game, seats } = openGame(opening, this.uid, now)
    // Партия та же, даже если номер на этот раз не прислали.
    const { id, started, plea, ask, moves } = this.game
    // О просьбах в снимке ни слова. Ходы те же, значит они ещё в силе.
    const pleas = moves.length === game.moves.length ? { plea, ask } : {}
    this.game = { ...game, id, started, ...pleas }
    this.seats = seats
    this.board = boardOf(game)
    this.step = opening.step
    this.isStale = false
    this.answered = null
    this.game.paused = snapshot.number(25) > 0
    if (snapshot.number(6) === ENDED) this.finish(readResult(snapshot.one(15), 1), now)
    this.settle(now)
  }

  take(id: number, message: Message): void {
    const room = roomOf(id, message)
    if (this.isOver || (room && !isSameRoom(room, this.room))) return
    const now = Date.now()
    this.handlers[id]?.(message, now)
    this.pleas.take(id, message)
    this.settle(now)
  }
  /** Партия пропала, пока нас не было, и чем кончилась, Fox не сказал. */
  vanish(): void {
    if (!this.isOver) this.finish({ winner: null, by: 'other', diff: null }, Date.now())
  }

  private readonly handlers: Partial<Record<number, Handler>> = {
    [GAME.beat]: (message) => {
      if (message.one(3).has(1) && message.one(3).number(1) !== this.step) this.isStale = true
    },
    [GAME.move]: (reply) => this.hearReply(reply),
    [GAME.pass]: (reply) => this.hearReply(reply),
    [GAME.resign]: (reply) => this.hearReply(reply),
    [GAME.moved]: (message, now) => {
      const point = readPoint(message, 1, 2, this.game.n)
      this.play(colorIn(message.number(3)), point, message.one(5), message.one(4), now)
    },
    [GAME.passed]: (message, now) => {
      const color = this.colorOf(message.number(3)) ?? this.game.turn
      this.play(color, null, message.one(2), message.one(1), now)
    },
    [GAME.clock]: (countdown, now) => this.hearClock(countdown, now),
    [GAME.clockAgain]: (message, now) => {
      // Часы пошли снова: подсчёта не будет.
      this.stopCount()
      this.hearClock(message.one(2), now)
    },
    [GAME.paused]: (message, now) => this.pause(true, message, 3, now),
    [GAME.resumed]: (message, now) => this.pause(false, message, 2, now),
    [GAME.count]: (reply) => {
      this.hearReply(reply)
      if (this.game.busy !== 'count' || this.isStale) return
      this.game.busy = null
      this.game.count = { stage: 'asked', winner: null, points: null, land: null }
    },
    [GAME.counted]: (message) => this.hearCount(message),
    [GAME.answer]: (reply) => this.hearAnswer(reply),
    [GAME.answered]: (message) => this.hearFoe(message),
    [GAME.undone]: () => void (this.isStale = true),
    [GAME.undoneOne]: () => void (this.isStale = true),
    [GAME.end]: (message, now) => this.finish(readResult(message, 2), now),
    [GAME.endOld]: (message, now) => this.finish(readResult(message, 2), now),
    [GAME.result]: (message, now) => this.finish(readResult(message, 2), now),
    [GAME.gone]: (message, now) => {
      if (this.colorOf(message.number(1)) === otherColor(this.game.me))
        this.game.away = now + message.number(2) * 1000
    },
    [GAME.back]: () => void (this.game.away = null),
  }

  private colorOf(uid: number): Color | null {
    return !uid ? null : uid === this.seats.B ? 'B' : uid === this.seats.W ? 'W' : null
  }
  /** Отказ: ход не принят, можно сходить иначе. */
  private hearReply(reply: Message): void {
    const code = reply.signed(1)
    if (code === OUT_OF_STEP) this.isStale = true
    else if (code) this.game.busy = null
  }
  private play(
    color: Color | null,
    point: Point | null,
    step: Message,
    countdown: Message,
    now: number,
  ): void {
    const { game } = this
    if (step.has(1) && step.number(1) <= this.step) return
    if (color !== game.turn) return void (this.isStale = true)
    this.board.force({ color, point })
    game.moves = [...game.moves, { c: color, p: point }]
    game.turn = otherColor(color)
    game.plea = null
    if (step.has(1)) this.step = step.number(1)
    if (color === game.me) game.busy = null
    // Соперник пошёл дальше: это тоже ответ.
    else game.away = game.ask = null
    setTime(game.clock, color, countdown, now)
    restart(game.clock, game.turn, now)
  }
  private hearClock(countdown: Message, now: number): void {
    const color = this.colorOf(countdown.number(5))
    if (color) setTime(this.game.clock, color, countdown, now)
  }
  private pause(isPaused: boolean, message: Message, first: number, now: number): void {
    const { game } = this
    game.paused = isPaused
    if (message.one(1).has(1)) this.step = message.one(1).number(1)
    const turn = this.colorOf(message.number(first))
    if (turn && turn !== game.turn) this.isStale = true
    for (const countdown of message.all(first + 1)) this.hearClock(countdown, now)
  }

  private stopCount(): void {
    this.game.count = null
    this.answered = null
    if (this.game.busy === 'answer' || this.game.busy === 'count') this.game.busy = null
  }
  private hearCount(message: Message): void {
    const { game } = this
    if (message.signed(1)) return this.stopCount()
    const kind = message.number(2)
    if (kind === COUNT_RESULT) {
      this.stopCount()
      game.count = readCount(message, game.n)
    } else if (game.count?.stage !== 'asked')
      game.count = { stage: 'request', winner: null, points: null, land: null }
  }
  /** Fox принял наш ответ. Отказ от подсчёта бывает и с кодом ошибки: он всё равно действует. */
  private hearAnswer(reply: Message): void {
    const { game, answered } = this
    if (game.busy === 'answer') game.busy = null
    this.answered = null
    if (reply.signed(1) === OUT_OF_STEP) this.isStale = true
    if (answered === false) game.count = null
    if (!answered || reply.signed(1) || !game.count) return
    if (game.count.stage === 'request') game.count.stage = 'wait'
    if (game.count.stage === 'offer') game.count.stage = 'agreed'
  }
  /** Что ответил соперник. */
  private hearFoe(message: Message): void {
    const { count } = this.game
    if (!message.number(1)) return this.stopCount()
    if (count && message.number(2) !== COUNT_RESULT && count.stage !== 'offer') count.stage = 'wait'
  }

  private finish(result: FoxResult, now: number): void {
    const { count } = this.game
    this.stopCount()
    // Досчитанную доску показываем вместе с землёй.
    if (result.by === 'score' && count?.land) this.game.count = count
    const nothing = { busy: null, plea: null, ask: null, away: null, paused: false }
    Object.assign(this.game, { phase: 'end', result, ended: now, ...nothing })
  }
  private settle(now: number): void {
    const { clock, paused, count, away, turn, me, phase } = this.game
    holdClock(clock, phase === 'end' || paused || !!count || (away !== null && turn !== me), now)
  }

  // Что делаем мы

  move(seen: unknown, point: unknown): void {
    const { me, n } = this.game
    this.checkTurn(seen)
    need(isPoint(point, n), 'point')
    need(!this.board.refusal(me, point), 'illegal')
    const [x, y] = [point.charCodeAt(0) - 97, point.charCodeAt(1) - 97]
    this.tell('move', GAME.move, { 1: x, 2: y, 3: this.side, 4: { 1: this.step } })
  }
  pass(seen: unknown): void {
    this.checkTurn(seen)
    this.tell('pass', GAME.pass, { 1: { 1: this.step } })
  }
  askCount(seen: unknown): void {
    this.checkTurn(seen)
    this.tell('count', GAME.count, { 1: 0 })
  }
  answer(yes: boolean): void {
    const { count, busy } = this.game
    need(!busy && (count?.stage === 'request' || count?.stage === 'offer'), 'phase', 409)
    this.answered = yes
    this.tell('answer', GAME.answer, { 1: yes, 2: count.stage === 'request' ? ASKED_TO_COUNT : COUNT_RESULT })
  }
  resign(): void {
    need(!this.isOver && this.game.busy !== 'resign', 'phase', 409)
    this.tell('resign', GAME.resign, { 1: this.side, 2: roomFields(this.room) })
  }

  private get side(): number {
    return this.game.me === 'B' ? 1 : 2
  }
  private checkTurn(seen: unknown): void {
    const { phase, busy, count, paused, turn, me, moves } = this.game
    need(phase === 'play' && !busy && !count && !paused, 'phase', 409)
    need(turn === me, 'turn', 409)
    need(seen === moves.length, 'stale', 409)
  }
  private tell(busy: FoxGame['busy'], id: number, fields: Fields): void {
    this.game.busy = busy
    this.sentAt = Date.now()
    this.send(id, fields)
  }
}
