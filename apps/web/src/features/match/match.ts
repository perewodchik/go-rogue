// Партия за столом: что написано на листе, что нажали и чего ждём.
import type { PersonId } from '@tropa/content'
import type { Engine, Style } from '@tropa/engine'
import type { Color, Point } from '@tropa/go'
import { createStore } from 'zustand'
import { getEngine, wakeCoach } from '../../model/index.ts'
import { note } from '../../platform/index.ts'
import type { Decision, Desk, PlayOptions } from '../../table/index.ts'
import type { Game, Help, HelpKind } from './game.ts'
import { styleOf } from './style.ts'
import { goalOf, nameOf } from './texts.ts'

export type PlayButton = HelpKind | 'pass' | 'resign' | 'stay' | 'flag'
/** Чем кончилось. */
export type Ending = 'count' | 'flag' | 'resign' | 'first'

/** Лист, пока играют. */
export interface PlayCard {
  /** Растёт с каждой новой надписью. */
  count: number
  busy: boolean
  /** Спросили, точно ли сдаётся. */
  resigning: boolean
  /** Подсказка стола. Важнее реплики соперника. */
  tip: string
  say: string
  turn: Color | null
  moves: number
  /** Кто только что спасовал. */
  passed: Color | null
  captured: Record<Color, number>
  help: Help | null
  canTakeBack: boolean
}
interface MatchState {
  /** null: партия закончена или считаем, на листе то, что написал сценарий. */
  card: PlayCard | null
  /** Под именем соперника: условия, итог или место разбора. */
  under: string[]
  /** Последняя реплика соперника. Пусто: он молчит. */
  parting: string
}

export class Match {
  readonly desk: Desk
  readonly game: Game
  /** Загружается, пока соперник здоровается. */
  readonly engine: Promise<Engine> = getEngine()
  readonly state
  readonly style: Style
  tip = ''
  say = ''
  /** Помощь, пас или подтверждённая сдача. Другие кнопки только меняют лист. */
  pressed: HelpKind | 'pass' | null = null
  ending: Ending | null = null
  resigning = false
  /** Соперник уже спорил о мёртвых камнях и второй раз не станет. */
  hasArgued = false
  /** Совет для той же позиции не меняется и вторую чашку не тратит. */
  advice: { key: string; point: Point | null; text: string } | null = null
  /** Что соперник решал и как ему велено ходить. Меняет это только панель разработчика. */
  decisions: Decision[] = []
  options: PlayOptions = { me: 'hand', foe: 'auto', ms: null }
  waiting: { decision: Decision; go(): void } | null = null
  private turn: AbortController | null = null
  private asking: AbortController | null = null
  private change: (() => void) | null = null

  constructor(desk: Desk, game: Game) {
    this.desk = desk
    this.game = game
    this.style = styleOf(game.terms.rival, game.terms.size)
    wakeCoach()
    this.state = createStore<MatchState>(() => ({ card: null, under: goalOf(game), parting: '' }))
  }

  get rival(): PersonId {
    return this.game.terms.rival
  }
  get foeName(): string {
    return this.game.terms.foeName ?? nameOf(this.rival)
  }
  get table() {
    return this.desk.table
  }

  showBoard(): void {
    this.table.show(this.game.board, this.game.lastPoint)
  }
  /** Переписывает лист. До этого старая надпись остаётся, даже если ход уже сделан. */
  draw(busy = this.game.turn !== this.game.me): void {
    const { game, resigning, tip, say, ending } = this
    const { board, log, turn, help } = game
    const last = log.at(-1)
    this.state.setState(({ card }) => ({
      card: {
        count: (card?.count ?? 0) + 1,
        busy,
        resigning,
        tip,
        say,
        turn: ending ? null : turn,
        moves: log.length,
        passed: last && !last.p ? last.c : null,
        captured: { B: board.capturedBy('B'), W: board.capturedBy('W') },
        help: help && { ...help },
        canTakeBack: game.canTakeBack(),
      },
    }))
  }
  /** Убирает кнопки партии: дальше на листе то, что пишет сценарий. */
  talk(under = goalOf(this.game), parting = ''): void {
    this.state.setState({ card: null, under, parting })
  }

  readonly press = (button: PlayButton): void => {
    if (button === 'resign' || button === 'stay') {
      this.resigning = button === 'resign'
      this.draw()
    } else if (button === 'flag') {
      note('resign', { count: this.game.log.length })
      this.ending = 'flag'
      this.turn?.abort()
    } else if (this.game.turn === this.game.me) {
      this.pressed = button
      this.asking?.abort()
    }
  }

  /** Прерывает и ход, и уход из-за стола. */
  get signal(): AbortSignal {
    const { signal } = this.desk
    return this.turn ? AbortSignal.any([signal, this.turn.signal]) : signal
  }
  /** Один ход или подсчёт. null: его прервали, партия решит заново, что дальше. */
  async takeTurn<T>(run: () => Promise<T>): Promise<T | null> {
    const turn = (this.turn = new AbortController())
    let result: T | null = null
    try {
      result = await run()
    } catch (error) {
      this.desk.signal.throwIfAborted()
      if (!turn.signal.aborted) throw error
    }
    this.turn = null
    this.change?.()
    if (this.change) result = null
    this.change = null
    return result
  }
  /** Бросить ход и поменять партию. После конца менять нечего. */
  interrupt(change: () => void): void {
    if (!this.turn || this.isOver) return
    this.change = change
    this.turn.abort()
  }
  sleep(ms: number): Promise<void> {
    return this.desk.sleep(ms, this.signal)
  }
  /** Запоминает решение соперника. Если ему велено спрашивать, ждёт разрешения. */
  async tell(decision: Decision): Promise<void> {
    this.decisions.push(decision)
    if (this.options.foe !== 'step') return
    try {
      await this.desk.wait<void>((go) => (this.waiting = { decision, go }), this.signal)
    } finally {
      this.waiting = null
    }
  }

  /** Ждёт, куда поставят камень. null: вместо хода нажали кнопку. */
  async askPoint(): Promise<Point | null> {
    this.pressed = null
    const { signal } = (this.asking = new AbortController())
    try {
      return await this.table.askMove(this.game.me, AbortSignal.any([signal, this.signal]))
    } catch (error) {
      if (!signal.aborted) throw error
      this.signal.throwIfAborted()
      return null
    }
  }

  /** Кладёт камень. Запись сохраняется, даже если человек ушёл, пока камень падал. */
  async put(point: Point, color: Color): Promise<number> {
    this.game.add(color, point)
    try {
      return await this.table.put(point, color)
    } finally {
      this.game.save()
    }
  }
  /** Что сходить этому цвету. */
  async think(color: Color, style: Style, ms: number, board = this.game.board) {
    const { komi } = this.game
    const engine = await this.engine
    const move = await engine.move({ board, color, komi, style, ms }, this.signal)
    this.signal.throwIfAborted()
    return move
  }
  /** Человек сдался, пока все думали. */
  get isOver(): boolean {
    return this.ending !== null
  }
}
