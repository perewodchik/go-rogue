// Партии по ссылке: позвать, сесть за доску, сходить, поговорить, сыграть ещё.
import { type Color, otherColor } from '@tropa/go'
import type { NewGame } from '@tropa/protocol'
import type { Player, PlayerKey } from '../accounts/player.ts'
import { cleanLine } from '../clean.ts'
import { Fault, need } from '../fault.ts'
import type { Untrusted } from '../http/messages.ts'
import type { Rooms } from './rooms.ts'
import { act, type ActionRequest } from './rules.ts'
import { finishGame, type GameState, readTerms, startGame } from './state.ts'
import { GONE, isHost, sideOf } from './view.ts'

const MAX_OPEN = 20
const MAX_TALK = 200

export class Games {
  private readonly rooms: Rooms

  constructor(rooms: Rooms) {
    this.rooms = rooms
  }

  create(host: Player, terms: Untrusted<NewGame>): GameState {
    const good = readTerms(terms)
    this.checkCount(host.who)
    return this.rooms.open({ ...good, host })
  }

  /** Сесть можно, пока место свободно. seat зовём, только когда человек правда садится. */
  join(game: GameState, keys: () => PlayerKey[], seat: () => Player): void {
    const taken = () => new Fault('taken', 409, { game: this.rooms.view(game, keys()) })
    if (game.phase !== 'wait') throw taken()
    const player = seat()
    if (sideOf(game, keys()) || isHost(game, keys())) return
    if (game.reserved && !keys().includes(game.reserved)) throw taken()
    startGame(game, player, Date.now())
    this.rooms.commit(game)
    this.rooms.seated(game)
  }

  act(game: GameState, keys: PlayerKey[], request: ActionRequest): void {
    if (request.type === 'cancel' && game.phase === 'wait') return this.withdraw(game, keys)
    const side = sideOf(game, keys)
    need(side, 'seat', 403)
    if (request.type === 'say') return this.say(game, side, request.t)
    if (request.type === 'again') return this.playAgain(game, side)
    try {
      act(game, side, request, Date.now())
    } catch (error) {
      if (!(error instanceof Fault)) throw error
      if (error.code === 'time') this.rooms.commit(game)
      // Отказ приносит свежую партию, чтобы экран сразу догнал сервер.
      error.more = { ...error.more, game: this.rooms.view(game, keys) }
      throw error
    }
    this.rooms.commit(game)
  }

  /** Хозяин забрал приглашение. */
  private withdraw(game: GameState, keys: PlayerKey[]): void {
    need(isHost(game, keys), 'seat', 403)
    finishGame(game, { winner: null, by: 'cancel' }, Date.now())
    this.rooms.commit(game)
    const before = game.prev ? this.rooms.load(game.prev) : null
    if (before?.next !== game.id) return
    before.next = null
    this.rooms.update(before)
  }

  private say(game: GameState, side: Color, words: unknown): void {
    const text = cleanLine(words, 140)
    need(text, 'empty')
    const now = Date.now()
    const recent = game.talk.filter((line) => line.c === side && now - line.at < 15e3)
    const last = recent.at(-1)
    need(recent.length < 6 && !(last && now - last.at < 500), 'slow', 429, { wait: 3 })
    game.talk.push({ c: side, t: text, at: now, k: game.moves.length })
    if (game.talk.length > MAX_TALK) game.talk.shift()
    this.rooms.update(game)
  }

  /** Новая партия с тем же соперником: цвета меняются, если нет форы. */
  private playAgain(game: GameState, side: Color): void {
    need(game.phase === 'end', 'phase', 409)
    const offered = game.next ? this.rooms.load(game.next) : null
    if (offered && offered.result?.by !== 'cancel') return
    const me = game.seats[side]
    const foe = game.seats[otherColor(side)]
    need(me && foe && foe.who !== GONE, 'phase', 409)
    this.checkCount(me.who)
    const { n, komi, counting, handicap, clock } = game
    const color = handicap ? side : otherColor(side)
    const next = this.rooms.open({
      n,
      komi,
      ...(counting && { counting }),
      handicap,
      clock,
      color,
      host: me,
      reserved: foe.who,
      prev: game.id,
    })
    game.next = next.id
    this.rooms.update(game)
  }

  private checkCount(who: PlayerKey): void {
    need(this.rooms.table.countOpen(who) < MAX_OPEN, 'many_games', 409)
  }
}
