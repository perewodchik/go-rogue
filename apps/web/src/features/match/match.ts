// Партия за столом: что написано на листе, что нажали и чего ждём.
import type { PersonId } from '@tropa/content'
import type { Engine, Style } from '@tropa/engine'
import type { Color, Point } from '@tropa/go'
import { createStore } from 'zustand'
import { getEngine } from '../../model/index.ts'
import type { Desk } from '../../table/index.ts'
import type { Game, Help, HelpKind } from './game.ts'
import { goalOf } from './texts.ts'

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
  private turn: AbortController | null = null

  constructor(desk: Desk, game: Game) {
    this.desk = desk
    this.game = game
    this.state = createStore<MatchState>(() => ({ card: null, under: goalOf(game), parting: '' }))
  }

  get rival(): PersonId {
    return this.game.terms.rival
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
      this.ending = 'flag'
      this.turn?.abort()
    } else if (this.game.turn === this.game.me) {
      this.pressed = button
      this.turn?.abort()
    }
  }

  /** Ждёт, куда поставят камень. null: вместо хода нажали кнопку. */
  async askPoint(): Promise<Point | null> {
    this.pressed = null
    this.turn = new AbortController()
    try {
      return await this.table.askMove(this.game.me, this.turn.signal)
    } catch (error) {
      this.desk.signal.throwIfAborted()
      if (!this.turn.signal.aborted) throw error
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
    const move = await engine.move({ board, color, komi, style, ms }, this.desk.signal)
    this.desk.signal.throwIfAborted()
    return move
  }
  /** Человек сдался, пока все думали. */
  get isOver(): boolean {
    return this.ending !== null
  }
}
