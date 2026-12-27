// Живые партии: копия в памяти, кто её смотрит, часы. Любая правка проходит через commit или update.
import type { ServerResponse } from 'node:http'
import type { GameBrief, GameView } from '@tropa/protocol'
import type { PlayerKey } from '../accounts/player.ts'
import { Fault } from '../fault.ts'
import type { Store } from '../store/store.ts'
import { checkClock, restClock, timeLeft, wakeClock } from './clock.ts'
import type { History } from './history.ts'
import { asPresence, type Company, Room } from './room.ts'
import { createGame, type GameState, isId, newId, type Opening } from './state.ts'
import { GameTable } from './table.ts'
import { briefGame, type Presence, viewGame } from './view.ts'

export class Rooms {
  readonly table: GameTable
  private readonly store: Store
  private readonly history: History
  private readonly live = new Map<string, GameState>()
  private readonly rooms = new Map<string, Room>()
  private readonly timers = new Map<string, NodeJS.Timeout>()
  /** Кто смотрит партии через другие копии сервера. На одном компьютере копия одна. */
  private far = new Map<string, Company>()
  /** Часы меняют партию сами, без запроса. В облаке такую запись надо провести через общий журнал. */
  onTimer: (work: () => void) => void = (work) => work()

  constructor(store: Store, history: History) {
    this.store = store
    this.table = new GameTable(store)
    this.history = history
  }

  load(id: string): GameState | null {
    if (!isId(id)) return null
    const live = this.live.get(id)
    if (live) return live
    const game = this.table.read(id)
    if (game && (game.phase !== 'end' || this.rooms.has(id))) this.live.set(id, game)
    if (game) this.watchClock(game)
    return game
  }
  find(id: string): GameState {
    const game = this.load(id)
    if (!game) throw new Fault('none', 404)
    return game
  }

  view(game: GameState, keys: PlayerKey[]): GameView {
    return viewGame(game, keys, this.presence(game.id))
  }
  openOf(keys: PlayerKey[]): GameBrief[] {
    return this.table
      .openOf(keys)
      .map((saved) => this.settle(this.live.get(saved.id) ?? saved))
      .filter(({ phase }) => phase !== 'end')
      .map((game) => briefGame(game, keys, this.presence(game.id)))
  }
  /** Время могло выйти, пока партию никто не открывал. */
  settle(game: GameState): GameState {
    if (checkClock(game, Date.now())) this.commit(game)
    return game
  }

  open(opening: Omit<Opening, 'id' | 'now'>): GameState {
    let id: string
    do id = newId()
    while (this.load(id))
    const game = createGame({ ...opening, id, now: Date.now() })
    this.live.set(id, game)
    this.table.save(game)
    return game
  }

  /** Ход сделан: запомнить, перевести часы, показать всем. Законченная партия уходит в историю. */
  commit(game: GameState): void {
    const ended = game.phase === 'end'
    this.store.transaction(() => {
      this.table.save(game)
      if (ended) this.history.remember(game)
    })
    this.watchClock(game)
    this.tell(game)
    if (ended && !this.rooms.has(game.id)) this.live.delete(game.id)
  }
  /** Изменилось не на доске: разговор, имя игрока, ссылка на следующую партию. */
  update(game: GameState): void {
    this.table.save(game)
    this.tell(game)
  }

  /** За доску сели: те, кто уже смотрел, стали игроками. */
  seated(game: GameState): void {
    this.rooms.get(game.id)?.notePresence()
    this.tell(game)
  }
  adopt(game: GameState, from: PlayerKey, to: PlayerKey): void {
    this.rooms.get(game.id)?.adopt(from, to)
  }

  watch(game: GameState, keys: PlayerKey[], watcher: string, res: ServerResponse): void {
    const { id } = game
    let room = this.rooms.get(id)
    if (!room) {
      const events = { left: () => this.showAgain(id), empty: () => this.leave(id) }
      room = new Room(events, () => this.far.get(id))
      this.rooms.set(id, room)
    }
    this.live.set(id, game)
    room.enter(game, keys, watcher, res)
  }

  /** Сервер запустили: партии продолжаются, время простоя никому не засчитываем. */
  start(): void {
    this.table.sweep()
    const now = Date.now()
    for (const id of this.table.playing()) {
      const game = this.find(id)
      wakeClock(game, now)
      this.watchClock(game)
    }
  }
  stop(): void {
    for (const timer of this.timers.values()) clearTimeout(timer)
    const now = Date.now()
    for (const game of this.live.values()) {
      if (!game.run) continue
      restClock(game, now)
      this.table.save(game)
    }
    for (const room of this.rooms.values()) room.close()
  }

  /** Поражение по времени приходит само, даже если соперник закрыл страницу. */
  watchClock(game: GameState): void {
    clearTimeout(this.timers.get(game.id))
    this.timers.delete(game.id)
    const left = timeLeft(game, Date.now())
    if (!Number.isFinite(left)) return
    const wait = Math.max(20, left + 30)
    const check = () => {
      const now = this.load(game.id)
      if (!now) return
      if (checkClock(now, Date.now())) this.commit(now)
      else this.watchClock(now)
    }
    this.timers.set(game.id, setTimeout(() => this.onTimer(check), wait).unref())
  }

  /** Кто смотрит партии через эту копию сервера. */
  get near(): Record<string, Company> {
    return Object.fromEntries([...this.rooms].map(([id, room]) => [id, room.near]))
  }
  /** Кто смотрит их через другие. Показываем только там, где что-то изменилось. */
  setFar(far: Map<string, Company>): void {
    const before = this.far
    this.far = far
    for (const id of this.rooms.keys()) {
      if (JSON.stringify(before.get(id)) === JSON.stringify(far.get(id))) continue
      const game = this.load(id)
      if (game) this.tell(game)
    }
  }
  /** Базу изменила другая копия сервера или запись отменили: копии в памяти больше не верны. */
  refresh(): void {
    const before = new Map([...this.rooms.keys()].map((id) => [id, JSON.stringify(this.live.get(id))]))
    this.live.clear()
    for (const [id, was] of before) {
      const game = this.load(id)
      if (!game || JSON.stringify(game) === was) continue
      this.tell(game)
      this.seated(game)
    }
  }

  private presence(id: string): Presence | undefined {
    const far = this.far.get(id)
    return this.rooms.get(id) ?? (far && asPresence(far))
  }
  /** Показывает партию без запроса. В облаке сначала догоняем журнал, иначе покажем вчерашнюю. */
  private showAgain(id: string): void {
    this.onTimer(() => {
      const game = this.rooms.has(id) && this.load(id)
      if (game) this.tell(game)
    })
  }
  private tell(game: GameState): void {
    this.rooms.get(game.id)?.tell(game)
  }
  private leave(id: string): void {
    this.rooms.delete(id)
    if (this.live.get(id)?.phase === 'end') this.live.delete(id)
  }
}
