// Один человек на Fox: вход, залы, поиск, партия. Связь рвётся, поэтому сеанс умеет войти снова сам.
import type { FoxAction, FoxFlaw, FoxHall, FoxPlayer, FoxStatus, FoxStep, FoxView } from '@tropa/protocol'
import { need } from '../fault.ts'
import type { Untrusted } from '../http/messages.ts'
import { enterFox, FoxRefusal, type Login } from './enter.ts'
import { FoxTable } from './FoxTable.ts'
import type { Gate, Letter } from './Gate.ts'
import { countPeople, enterHalls } from './halls.ts'
import type { Address } from './Link.ts'
import { GAME, GATE, HALLS, SERVICE } from './names.ts'
import { type FoxCarry, Past } from './Past.ts'
import { isSameRoom, type Opening, readSnapshot, readStart, type Room, roomFields } from './opening.ts'
import { playAt } from './play.ts'
import { Search } from './Search.ts'
import type { Fields, Message } from './wire.ts'

const STAGE = 15e3
/** Паузы между попытками вернуться. */
const WAITS = [1e3, 2e3, 4e3, 8e3, 15e3]
const GIVE_UP = 5 * 60e3
const PEOPLE_EVERY = 25e3
/** Столько ждём ответа на ход, прежде чем спросить партию целиком. */
const TOO_LONG = 8e3
const MOST_ASKS = 3

export interface FoxListener {
  /** Что-то изменилось. */
  onChange(): void
  /** Fox проверил пароль. */
  onVerdict(login: Login, isRight: boolean): void
}

export class FoxSession {
  private status: FoxStatus = 'off'
  private step: FoxStep | null = null
  private flaw: FoxFlaw | null = null
  private user: FoxPlayer | null = null
  private halls: FoxHall[] = []
  private table: FoxTable | null = null
  private readonly past = new Past()
  private login: Login | null = null
  private gate: Gate | null = null
  private life = new AbortController()
  private retry?: NodeJS.Timeout
  private tries = 0
  private lostAt = 0
  private countedAt = 0
  private asks = 0
  private askedAt = 0
  /** Партию объявили, а за доску Fox ещё не позвал. */
  private isSitting = false
  private readonly search = new Search((id, fields) => this.gate?.send(SERVICE.halls, id, fields))
  private readonly entry: Address
  private readonly listener: FoxListener

  constructor(entry: Address, listener: FoxListener) {
    this.entry = entry
    this.listener = listener
  }

  view(): Omit<FoxView, 'saved'> {
    const { status, step, flaw, user, halls, search, table, past } = this
    return {
      now: Date.now(),
      status,
      step,
      flaw,
      user,
      halls,
      search: search.view ?? past.search,
      missed: search.missed,
      game: table?.game ?? past.game,
    }
  }
  get isOff(): boolean {
    return this.status === 'off'
  }
  /** Разговор на полуслове: рвать связь сейчас не стоит. */
  get isBusy(): boolean {
    return this.isSitting || !!this.table?.game.busy
  }
  private onChange(): void {
    this.listener.onChange()
  }

  // Вход и связь

  enter(login: Login): void {
    this.leave()
    this.login = login
    this.status = 'enter'
    this.connect()
  }
  /** Сеанс начала другая копия сервера. Для человека это тот же сеанс, на миг потерявший связь. */
  resume({ login, user, halls, ...past }: FoxCarry): void {
    this.leave()
    Object.assign(this, { login, user, halls, status: user ? 'lost' : 'enter' })
    this.past.take(past)
    this.connect()
  }
  /** С чем сеанс продолжит другая копия. null: продолжать нечего. */
  carry(): FoxCarry | null {
    const { login, user, halls, table } = this
    if (!login) return null
    const { search, game } = this.view()
    return { login, user, halls, search, game, room: table?.room ?? this.past.room }
  }
  leave(flaw: FoxFlaw | null = null): void {
    this.cut()
    this.past.forget()
    this.login = this.user = this.table = this.step = null
    this.halls = []
    this.status = 'off'
    this.flaw = flaw
    this.tries = this.lostAt = 0
    this.onChange()
  }
  private cut(): void {
    clearTimeout(this.retry)
    this.isSitting = false
    this.life.abort()
    this.gate = null
    this.search.forget()
  }

  private connect(): void {
    const life = (this.life = new AbortController())
    this.settleIn(life.signal).catch((error: Error) => {
      if (life.signal.aborted) return
      const flaw = error instanceof FoxRefusal ? error.flaw : 'silent'
      if (flaw === 'password') this.listener.onVerdict(this.login!, false)
      this.lose(flaw)
    })
  }
  private async settleIn(signal: AbortSignal): Promise<void> {
    const { gate, user } = await enterFox(this.entry, this.login!, signal, (step) => {
      this.step = step
      this.onChange()
    })
    signal.throwIfAborted()
    this.listener.onVerdict(this.login!, true)
    this.gate = gate
    this.user = user
    this.step = 'halls'
    this.onChange()
    gate.onLetter = (letter) => this.take(letter)
    gate.onLost = () => !signal.aborted && this.lose('silent')
    gate.onBeat = () => this.beat()
    const { halls, unfinished } = await enterHalls(gate)
    this.halls = halls
    this.countedAt = Date.now()
    await this.bringBack(gate, unfinished)
    signal.throwIfAborted()
    this.status = 'on'
    this.step = this.flaw = null
    this.tries = this.lostAt = 0
    const hall = this.past.settle(!!this.table)
    if (hall !== null) this.search.want(hall)
    this.onChange()
  }
  /** Осталась начатая партия: садимся за неё снова. */
  private async bringBack(gate: Gate, unfinished: Message): Promise<void> {
    const isLeft = !unfinished.signed(1) && unfinished.number(2) === SERVICE.game
    const mine = this.table && !this.table.isOver ? this.table : null
    if (!isLeft && !mine) return
    gate.send(SERVICE.game, GAME.snapshot, {}, isLeft ? unfinished.number(3) : mine!.room.server)
    const snapshot = await gate.wait(SERVICE.game, GAME.snapshot, STAGE).catch((error: Error) => {
      if (isLeft) throw error
      return null
    })
    if (snapshot && !snapshot.signed(1)) this.takeSnapshot(snapshot, true)
    // Партия кончилась без нас, и вместо неё вернулась другая или никакая.
    if (mine && (this.table !== mine || !snapshot || snapshot.signed(1))) mine.vanish()
  }

  private lose(flaw: FoxFlaw): void {
    const now = Date.now()
    this.lostAt ||= now
    if (flaw !== 'silent' || this.status === 'enter' || now - this.lostAt > GIVE_UP) return this.leave(flaw)
    this.cut()
    this.status = 'lost'
    this.step = null
    const wait = WAITS[Math.min(this.tries++, WAITS.length - 1)]
    this.retry = setTimeout(() => this.connect(), wait).unref()
    this.onChange()
  }

  // Что говорит Fox

  private take({ service, id, server, message }: Letter): void {
    // Письмо, которого мы не поняли, сеанс не рвёт: партию спросим целиком.
    try {
      if (service === SERVICE.gate && id === GATE.kicked) return this.leave('kicked')
      if (service === SERVICE.halls) this.takeHalls(id, message)
      if (service === SERVICE.game) this.takeGame(id, server, message)
    } catch (error) {
      console.error(new Date().toISOString(), 'Fox', id, error)
      if (this.table) this.table.isStale = true
    }
    if (this.table?.isStale) this.askSnapshot(this.table)
    this.onChange()
  }
  private takeHalls(id: number, message: Message): void {
    if (id === HALLS.people) this.halls = countPeople(this.halls, message)
    else if (id === HALLS.entered) {
      if (message.signed(1)) return
      this.search.forget()
      this.isSitting = false
      this.gate!.send(SERVICE.game, GAME.ready, {}, message.number(3))
    } else this.search.take(id, message)
  }
  private takeGame(id: number, server: number, message: Message): void {
    if (id === GAME.start) {
      this.isSitting = true
      return this.sit(readStart(message))
    }
    if (id === GAME.snapshot) return message.signed(1) ? undefined : this.takeSnapshot(message, this.asks > 0)
    if (this.table && server === this.table.room.server) this.table.take(id, message)
  }
  private takeSnapshot(message: Message, isAsked: boolean): void {
    const opening = readSnapshot(message)
    if (!this.table || !isSameRoom(this.table.room, opening.room)) this.sit(opening)
    this.table!.restore(opening, message, isAsked)
    this.asks = 0
  }
  private sit(opening: Opening): void {
    // Партию начали второй раз: это та же партия после обрыва.
    if (this.table && isSameRoom(this.table.room, opening.room)) return void (this.table.isStale = true)
    this.search.forget()
    this.asks = 0
    this.table = new FoxTable(opening, this.gate!.uid, this.sendTo(opening.room))
    this.past.adopt(this.table)
  }
  private sendTo({ server }: Room) {
    return (id: number, fields: Fields) => this.gate?.send(SERVICE.game, id, fields, server)
  }

  /** Просит партию целиком. Не чаще раза в несколько секунд: ответ мог задержаться. */
  private askSnapshot({ room }: FoxTable): void {
    const now = Date.now()
    if (this.asks && now - this.askedAt < TOO_LONG) return
    if (this.asks >= MOST_ASKS) return this.lose('silent')
    this.asks++
    this.askedAt = now
    this.gate?.send(SERVICE.game, GAME.snapshot, { 1: roomFields(room) }, room.server)
  }
  private beat(): void {
    const now = Date.now()
    const { gate, table } = this
    this.search.check()
    if (table && !table.isOver) {
      gate!.send(SERVICE.game, GAME.beat, { 1: gate!.ticks, 3: roomFields(table.room) }, table.room.server)
      if (table.isStale || (table.game.busy && now - table.sentAt > TOO_LONG)) this.askSnapshot(table)
    } else if (this.status === 'on' && now - this.countedAt > PEOPLE_EVERY) {
      this.countedAt = now
      gate!.send(SERVICE.halls, HALLS.people)
    }
  }

  // Что делает человек

  /** Никто не смотрит: играть найденную партию будет некому. */
  stopSearch(): void {
    this.search.want(null)
    this.onChange()
  }
  do(action: Untrusted<FoxAction>): void {
    need(this.status !== 'off' && this.status !== 'enter', 'fox_off', 409)
    need(this.status === 'on', 'fox_lost', 409)
    if (action.type === 'find') this.find(action.hall)
    else if (action.type === 'stop') this.search.want(null)
    else playAt(this.table, action)
    this.onChange()
  }
  private find(hall: unknown): void {
    need(!this.table || this.table.isOver, 'phase', 409)
    need(typeof hall === 'number' && this.halls.some(({ id }) => id === hall), 'terms')
    this.table = null
    this.past.forget()
    this.search.want(hall)
  }
}
