// С чем сеанс переходит в другую копию сервера. Пока Fox не прислал партию, показываем то, что знала прежняя.
import type { FoxGame, FoxHall, FoxPlayer, FoxSearch } from '@tropa/protocol'
import type { Login } from './enter.ts'
import type { FoxTable } from './FoxTable.ts'
import { isSameRoom, type Room } from './opening.ts'

export interface FoxCarry {
  login: Login
  /** null: войти ещё не успели. */
  user: FoxPlayer | null
  halls: FoxHall[]
  search: FoxSearch | null
  game: FoxGame | null
  room: Room | null
}

export class Past {
  game: FoxGame | null = null
  search: FoxSearch | null = null
  room: Room | null = null

  take({ game, search, room }: Pick<FoxCarry, 'game' | 'search' | 'room'>): void {
    Object.assign(this, { game, search, room })
  }
  forget(): void {
    this.game = this.search = this.room = null
  }
  /** Та же партия: номер у неё прежний, даже если на этот раз Fox его не прислал. */
  adopt(table: FoxTable): void {
    const { game, room } = this
    if (game && room && isSameRoom(room, table.room))
      Object.assign(table.game, { id: game.id, started: game.started })
  }
  /** Вошли. Возвращает зал, в котором надо искать дальше. */
  settle(hasTable: boolean): number | null {
    const { game, search } = this
    this.forget()
    if (hasTable) return null
    // Итог остаётся на экране, пока не начнут искать снова.
    if (game) this.game = game.phase === 'end' ? game : endedAlone(game)
    return search?.hall ?? null
  }
}

/** Партия кончилась без нас, и чем, Fox не сказал. */
const endedAlone = (game: FoxGame): FoxGame => ({
  ...game,
  phase: 'end',
  result: { winner: null, by: 'other', diff: null },
  clock: { ...game.clock, stop: game.clock.stop ?? Date.now() },
  busy: null,
  count: null,
  plea: null,
  ask: null,
  away: null,
  paused: false,
  ended: Date.now(),
})
