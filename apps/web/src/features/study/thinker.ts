// Спрашивает компьютер о позициях анализа: об открытой сразу, об остальных ходах ветки по очереди.
import type { Reading } from '@tropa/engine'
import type { Board, Color, Point } from '@tropa/go'
import type { StoreApi } from 'zustand'
import type { Study } from '../../table/index.ts'
import { coarseFirst } from './graph.ts'
import { useStudyOptions } from './options.ts'
import { readPosition } from './reader.ts'

export interface Thoughts {
  reading: Known | null
  isReading: boolean
  hasFailed: boolean
  /** Счёт после каждого посчитанного хода: из него рисуют график. */
  leads: ReadonlyMap<number, number>
  /** Человек попросил посчитать всю ветку. Новые ходы считаем тоже. */
  hasGraph: boolean
}
export interface Known {
  at: number
  hasMoves: boolean
  value: Reading
}
export const NO_THOUGHTS: Thoughts = {
  ...{ reading: null, isReading: false, hasFailed: false },
  ...{ leads: new Map(), hasGraph: false },
}
type State = Thoughts & { study: Study; at: number }
interface Source {
  boardAt(id: number): Board
  /** Чей ход по очереди. */
  turnAt(id: number): Color
  /** Партия кончилась: ходов больше нет, а счёт нужен всегда. */
  isOver(id: number): boolean
}
/** Пока ходы листают подряд, компьютер не дёргаем. */
const CALM = 140
/** Пока считается открытая позиция, график ждёт. */
const AFTER_MAIN = 60
const pause = (time: number) => new Promise((done) => setTimeout(done, time))

export class Thinker {
  private readonly known = new Map<number, Known>()
  private asking = new AbortController()
  private counting = new AbortController()
  private readonly store: StoreApi<State>
  private readonly source: Source

  constructor(store: StoreApi<State>, source: Source) {
    this.store = store
    this.source = source
  }
  stop(): void {
    this.asking.abort()
    this.counting.abort()
  }

  /** Открытая позиция, если помощь разрешена и включена. */
  think(): void {
    this.asking.abort()
    const { study, at } = this.store.getState()
    const { land, best } = useStudyOptions.getState()
    const isOver = this.source.isOver(at)
    const hasMoves = best && study.help === 'full' && !isOver
    if (study.help === 'own' || !(land || hasMoves || isOver))
      return this.store.setState({ reading: null, isReading: false, hasFailed: false })
    const known = this.known.get(at)
    const isDone = !!known && (known.hasMoves || !hasMoves)
    this.store.setState({ isReading: !isDone, hasFailed: false, ...(known && { reading: known }) })
    if (isDone) return
    const { signal } = (this.asking = new AbortController())
    void this.guarded(signal, async () => {
      await pause(CALM)
      signal.throwIfAborted()
      // Земля и счёт готовы раньше, чем сравнение ходов: показываем их сразу.
      if (!known) this.store.setState({ reading: await this.look(at, false, signal) })
      if (hasMoves) this.store.setState({ reading: await this.look(at, true, signal) })
      this.store.setState({ isReading: false })
    })
  }

  /** Лучший ход здесь. null: пора пасовать. undefined: не узнали. */
  async bestMove(): Promise<Point | null | undefined> {
    const { at } = this.store.getState()
    const known = this.known.get(at)
    if (known?.hasMoves) return known.value.moves[0]?.point ?? null
    this.asking.abort()
    const { signal } = (this.asking = new AbortController())
    this.store.setState({ isReading: true, hasFailed: false })
    let found: Known | undefined
    await this.guarded(signal, async () => {
      found = await this.look(at, true, signal)
      this.store.setState({ isReading: false })
    })
    return found && (found.value.moves[0]?.point ?? null)
  }

  /** Счёт после каждого хода ветки. То, что уже знаем, второй раз не считаем. */
  count(line: readonly number[]): void {
    this.counting.abort()
    const { signal } = (this.counting = new AbortController())
    void this.guarded(signal, async () => {
      for (const id of coarseFirst(line)) {
        if (this.store.getState().leads.has(id)) continue
        while (this.store.getState().isReading) {
          await pause(AFTER_MAIN)
          signal.throwIfAborted()
        }
        const { lead } = await this.read(id, { hasMoves: false, isQuick: true }, signal)
        this.plot(id, lead)
      }
    })
  }

  private async look(at: number, hasMoves: boolean, signal: AbortSignal): Promise<Known> {
    const value = await this.read(at, { hasMoves }, signal)
    const known = { at, hasMoves, value }
    this.known.set(at, known)
    this.plot(at, value.lead)
    return known
  }
  private plot(at: number, lead: number): void {
    this.store.setState(({ leads }) => ({ leads: new Map(leads).set(at, lead) }))
  }
  private async read(at: number, how: Parameters<typeof readPosition>[1], signal: AbortSignal) {
    const { study } = this.store.getState()
    const position = { ...study, board: this.source.boardAt(at), toMove: this.source.turnAt(at) }
    const value = await readPosition(position, how, signal)
    signal.throwIfAborted()
    return value
  }
  private async guarded(signal: AbortSignal, work: () => Promise<void>): Promise<void> {
    try {
      await work()
    } catch (error) {
      if (signal.aborted) return
      reportError(error)
      this.store.setState({ reading: null, isReading: false, hasFailed: true, hasGraph: false })
    }
  }
}
