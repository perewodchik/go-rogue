// Просьбы за доской: вернуть ход или разойтись вничью. Просим мы, просит соперник, каждый ждёт ответа.
import type { FoxGame, FoxPlea } from '@tropa/protocol'
import { need } from '../fault.ts'
import { GAME, OUT_OF_STEP } from './names.ts'
import { type Room, roomFields } from './opening.ts'
import type { Fields, Message } from './wire.ts'

interface PleaTable {
  uid: number
  room: Room
  game(): FoxGame
  /** Номер последнего события партии. */
  step(): number
  tell(busy: FoxGame['busy'], id: number, fields: Fields): void
  /** Отказ снимает ожидание или просит партию целиком. */
  hearReply(reply: Message): void
}

export class Pleas {
  private readonly table: PleaTable

  constructor(table: PleaTable) {
    this.table = table
  }

  take(id: number, message: Message): void {
    if (id === GAME.undo) this.hearAsk('undo', message)
    else if (id === GAME.draw) this.hearAsk('draw', message)
    else if (id === GAME.undoAsked) this.hearPlea('undo', message)
    else if (id === GAME.drawAsked) this.hearPlea('draw', message)
    else if (id === GAME.undoReply || id === GAME.drawReply) this.hearOwnReply(message)
    // На согласие доску вернёт или партию закончит отдельное сообщение.
    else if ((id === GAME.undoReplied || id === GAME.drawReplied) && !message.number(1))
      this.table.game().ask = null
  }
  /** Fox передал сопернику нашу просьбу или отказался передавать. */
  private hearAsk(about: FoxPlea, reply: Message): void {
    this.table.hearReply(reply)
    const game = this.table.game()
    if (game.busy !== 'ask' || reply.signed(1) === OUT_OF_STEP) return
    game.busy = null
    game.ask = about
  }
  private hearPlea(about: FoxPlea, message: Message): void {
    // О своей просьбе Fox может напомнить и нам.
    if (message.number(1) !== this.table.uid) this.table.game().plea = about
  }
  /** Согласились вернуть ход: доска изменится, когда Fox скажет об этом сам. */
  private hearOwnReply(reply: Message): void {
    this.table.hearReply(reply)
    if (reply.signed(1)) return
    const game = this.table.game()
    if (game.busy === 'reply') game.busy = null
    game.plea = null
  }

  /** Просить можно и после ответа соперника: сколько ходов снять, решает Fox. */
  ask(about: FoxPlea, seen: unknown): void {
    const { phase, busy, count, paused, ask, plea, moves, me } = this.table.game()
    need(phase === 'play' && !busy && !count && !paused && !ask && !plea, 'phase', 409)
    need(seen === moves.length, 'stale', 409)
    need(about === 'draw' || moves.some(({ c }) => c === me), 'undo_none', 409)
    const room = roomFields(this.table.room)
    if (about === 'undo') this.table.tell('ask', GAME.undo, { 1: { 1: this.table.step() }, 2: room })
    else this.table.tell('ask', GAME.draw, { 1: 0, 2: room })
  }
  reply(yes: boolean): void {
    const { plea, busy } = this.table.game()
    need(plea && !busy, 'phase', 409)
    const id = plea === 'undo' ? GAME.undoReply : GAME.drawReply
    this.table.tell('reply', id, { 1: yes, 2: roomFields(this.table.room) })
  }
}
