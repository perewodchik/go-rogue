// Поиск соперника. Что хочет человек и что уже знает Fox, это разное:
// ответы приходят не сразу, поэтому в пути всегда не больше одной просьбы.
import type { FoxSearch, FoxView } from '@tropa/protocol'
import { HALLS } from './names.ts'
import type { Fields, Message } from './wire.ts'

/** Столько ждём ответа на просьбу, прежде чем повторить. */
const TOO_LONG = 10e3

export class Search {
  missed: FoxView['missed'] = null
  private wanted: number | null = null
  /** Зал, в котором Fox сейчас ищет. */
  private running: number | null = null
  private sent: { what: 'search' | 'cancel'; hall: number; at: number } | null = null
  private since = 0
  private till: number | null = null
  private readonly send: (id: number, fields?: Fields) => void

  constructor(send: (id: number, fields?: Fields) => void) {
    this.send = send
  }

  get view(): FoxSearch | null {
    return this.wanted === null ? null : { hall: this.wanted, since: this.since, till: this.till }
  }

  /** null: передумали. */
  want(hall: number | null): void {
    this.missed = null
    if (hall === this.wanted) return
    this.wanted = hall
    this.since = Date.now()
    this.till = null
    this.push()
  }
  /** Партия началась или связь пропала: Fox больше не ищет. */
  forget(): void {
    this.wanted = this.running = this.sent = this.till = this.missed = null
  }
  /** Ответ потерялся. */
  check(): void {
    if (!this.sent || Date.now() - this.sent.at < TOO_LONG) return
    this.sent = null
    this.push()
  }

  take(id: number, answer: Message): void {
    if (id === HALLS.search) this.started(answer)
    else if (id === HALLS.searchTimeout) this.stopped('nobody')
    else if (id === HALLS.cancel || id === HALLS.cancelled) this.stopped('refused')
  }
  private started(answer: Message): void {
    if (this.sent?.what !== 'search') return
    const { hall } = this.sent
    this.sent = null
    if (answer.signed(1)) return this.give(hall, 'refused')
    this.running = hall
    const seconds = answer.number(3)
    this.till = seconds ? Date.now() + seconds * 1000 : null
    this.push()
  }
  private stopped(why: 'nobody' | 'refused'): void {
    const hall = this.running
    // Опоздавшая весть о прошлом поиске: новый Fox ещё не подтвердил.
    if (hall === null) return
    const isOurs = this.sent?.what === 'cancel'
    this.running = this.sent = null
    // Мы сами просили остановить: следующий поиск, если его уже хотят, начнётся сейчас.
    if (isOurs) this.push()
    else this.give(hall, why)
  }
  /** В этом зале не вышло. Если человек уже выбрал другой, ищем там. */
  private give(hall: number, why: 'nobody' | 'refused'): void {
    if (this.wanted === hall) {
      this.wanted = this.till = null
      this.missed = why
    }
    this.push()
  }

  private push(): void {
    if (this.sent || this.running === this.wanted) return
    if (this.running !== null) {
      this.sent = { what: 'cancel', hall: this.running, at: Date.now() }
      return this.send(HALLS.cancel)
    }
    if (this.wanted === null) return
    this.sent = { what: 'search', hall: this.wanted, at: Date.now() }
    this.send(HALLS.search, { 1: this.wanted, 2: false })
  }
}
