// Турнир: играет партии по расписанию одну за другой и рассказывает экрану, что на доске.
import type { Engine } from '@tropa/engine'
import type { Move } from '@tropa/go'
import { createStore } from 'zustand'
import { newEngine } from '../../../model/index.ts'
import { styleOf } from './bots.ts'
import { addBotGame, type BotGame, freshMoment } from './ledger.ts'
import { packMoves } from './moves.ts'
import { playGame, type Progress } from './play-game.ts'
import type { Pairing } from './schedule.ts'

/** fast: ходы не показываем, на доске только итог каждой партии. */
export type Speed = 'slow' | 'normal' | 'fast'
const MOVE_PAUSE: Record<Speed, number> = { slow: 1600, normal: 550, fast: 0 }
const GAME_PAUSE: Record<Speed, number> = { slow: 4000, normal: 2500, fast: 0 }

export interface LiveGame extends Pairing {
  size: number
  moves: Move[]
  /** Шанс чёрных. */
  chance: number
  result: BotGame | null
}
export interface ArenaState {
  status: 'idle' | 'playing' | 'paused'
  speed: Speed
  live: LiveGame | null
  /** Какая партия по счёту и сколько всего. */
  number: number
  total: number
  pairing: Pairing | null
  size: number
  hasFailed: boolean
}

/** Свой поток: партия игрока ждать не должна. Он один на все заходы на вкладку. */
let own: Promise<Engine> | undefined

export class Arena {
  readonly state = createStore<ArenaState>(() => ({
    status: 'idle',
    speed: 'normal',
    live: null,
    number: 0,
    total: 0,
    pairing: null,
    size: 9,
    hasFailed: false,
  }))
  private readonly closed: AbortSignal
  private control = new AbortController()

  /** closed: ушли с вкладки. */
  constructor(closed: AbortSignal) {
    this.closed = closed
    closed.addEventListener('abort', this.stop)
  }

  setSpeed = (speed: Speed): void => this.state.setState({ speed })
  pause = (): void => this.state.setState({ status: 'paused' })
  resume = (): void => this.state.setState({ status: 'playing' })
  stop = (): void => {
    this.control.abort()
    this.state.setState({ status: 'idle', pairing: null })
  }

  async start(plan: readonly Pairing[], size: number): Promise<void> {
    this.stop()
    if (this.closed.aborted) return
    const { signal } = (this.control = new AbortController())
    this.state.setState({ status: 'playing', total: plan.length, size, live: null, hasFailed: false })
    try {
      const engine = await (own ??= newEngine())
      for (const [i, pairing] of plan.entries()) {
        signal.throwIfAborted()
        this.state.setState({ number: i + 1, pairing })
        await this.play(engine, pairing, size, signal)
      }
      this.state.setState({ status: 'idle', pairing: null })
    } catch {
      if (signal.aborted) return
      own = undefined
      this.state.setState({ status: 'idle', pairing: null, hasFailed: true })
    }
  }

  private async play(engine: Engine, pairing: Pairing, size: number, signal: AbortSignal): Promise<void> {
    let last: Progress = { moves: [], chance: 0.5 }
    const show = (result: BotGame | null) =>
      this.state.setState({ live: { ...pairing, size, ...last, result } })
    if (this.state.getState().speed !== 'fast') show(null)
    const { winner, margin, moves } = await playGame({
      size,
      engine,
      styles: { B: styleOf(pairing.black, size), W: styleOf(pairing.white, size) },
      signal,
      onMove: async (progress) => {
        last = progress
        const { speed, status } = this.state.getState()
        if (speed !== 'fast' || status === 'paused') show(null)
        await this.rest(MOVE_PAUSE, signal)
      },
    })
    signal.throwIfAborted()
    const game: BotGame = {
      at: freshMoment(),
      size,
      ...pairing,
      winner,
      margin,
      count: moves.length,
      moves: packMoves(moves),
    }
    addBotGame(game)
    last = { moves, chance: winner === 'B' ? 1 : 0 }
    show(game)
    await this.rest(GAME_PAUSE, signal)
  }

  /** Перерыв по скорости, а если нажали паузу, то до продолжения. */
  private async rest(pauses: Record<Speed, number>, signal: AbortSignal): Promise<void> {
    const ms = pauses[this.state.getState().speed]
    if (ms) await until(signal, (done) => void setTimeout(done, ms))
    if (this.state.getState().status !== 'paused') return
    await until(signal, (done) => {
      const forget = this.state.subscribe(({ status }) => {
        if (status === 'paused') return
        forget()
        done()
      })
    })
  }
}

/** Ждёт сигнала, но не дольше, чем открыта вкладка и идёт турнир. */
function until(signal: AbortSignal, wait: (done: () => void) => void): Promise<void> {
  return new Promise((done, fail) => {
    if (signal.aborted) return fail(signal.reason)
    const cancel = () => fail(signal.reason)
    signal.addEventListener('abort', cancel, { once: true })
    wait(() => {
      signal.removeEventListener('abort', cancel)
      done()
    })
  })
}
