// Человек поменял имя, завёл аккаунт или удалил его: что при этом происходит с его партиями.
import { otherColor } from '@tropa/go'
import { type Player, type PlayerKey, userKey } from '../accounts/player.ts'
import type { UserRow } from '../accounts/accounts.ts'
import type { History } from './history.ts'
import type { Rooms } from './rooms.ts'
import { finishGame, type GameState } from './state.ts'
import { GONE, sideOf } from './view.ts'

const playersOf = (game: GameState, who: PlayerKey): Player[] =>
  [game.host, game.seats.B, game.seats.W].filter((player) => player?.who === who) as Player[]

export class Owners {
  private readonly rooms: Rooms
  private readonly history: History

  constructor(rooms: Rooms, history: History) {
    this.rooms = rooms
    this.history = history
  }

  /** Гость завёл аккаунт: его места и записи переходят к нему. */
  adopt(guest: PlayerKey, user: UserRow): void {
    const who = userKey(user.id)
    for (const game of this.gamesOf(guest)) {
      for (const player of playersOf(game, guest))
        Object.assign(player, { who, name: user.name, face: user.face })
      if (game.reserved === guest) game.reserved = who
      this.rooms.adopt(game, guest, who)
      this.rooms.update(game)
      this.history.foeJoined(game.id, guest)
    }
    this.history.move(guest, who)
  }

  rename(user: UserRow): void {
    const who = userKey(user.id)
    for (const game of this.gamesOf(who)) {
      const players = playersOf(game, who)
      if (game.phase === 'end' || !players.length) continue
      for (const player of players) Object.assign(player, { name: user.name, face: user.face })
      this.rooms.update(game)
    }
  }

  /** Аккаунт удалён: у соперников партии остаются, но уже без имени. */
  forget(who: PlayerKey): void {
    for (const game of this.gamesOf(who)) {
      const players = playersOf(game, who)
      if (!players.length) continue
      if (game.phase !== 'end') this.abandon(game, who)
      for (const player of players) Object.assign(player, { who: GONE, name: '', face: 'hero-a' })
      game.talk = game.talk.filter((line) => game.seats[line.c]?.who !== GONE)
      this.rooms.update(game)
      this.rooms.watchClock(game)
      this.history.hideFoe(game.id, who)
    }
    this.history.clear(who)
  }

  private abandon(game: GameState, who: PlayerKey): void {
    const side = sideOf(game, [who])
    const early = game.phase === 'wait' || game.moves.length < 2 || !side
    finishGame(
      game,
      early ? { winner: null, by: 'cancel' } : { winner: otherColor(side), by: 'resign' },
      Date.now(),
    )
    this.history.remember(game)
  }

  private gamesOf(who: PlayerKey): GameState[] {
    return this.rooms.table.idsOf(who).map((id) => this.rooms.find(id))
  }
}
