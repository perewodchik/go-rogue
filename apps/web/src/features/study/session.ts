// Один разбор: дерево ходов, место в нём, инструмент и оценка компьютера. Экран его только показывает.
import type { Reading } from '@tropa/engine'
import type { Board, Color, Point, Refusal } from '@tropa/go'
import { create } from 'zustand'
import { knock } from '../../model/index.ts'
import type { Study } from '../../table/index.ts'
import { besideOf } from './map.ts'
import { setStudyOptions, type StudyOptions, useStudyOptions } from './options.ts'
import { readPosition } from './reader.ts'
import { keep, restore } from './saved.ts'
import { Boards, canCut, cut, follow, grow, letter, pathTo, ROOT, type Tree, turnAt, twigAt } from './tree.ts'

/** turns: цвета по очереди. B и W: всегда этот цвет. letter: буквы вместо камней. */
export type Tool = 'turns' | Color | 'letter'
export interface StudyState {
  study: Study
  tree: Tree
  at: number
  /** Откуда начали: сюда возвращает «К началу разбора». */
  home: number
  tool: Tool
  /** Вырезку раскрыли до всей доски. */
  isWide: boolean
  /** Почему камень не встал. */
  refusal: Refusal | null
  reading: { at: number; hasMoves: boolean; value: Reading } | null
  isReading: boolean
  hasFailed: boolean
}
/** Пока ходы листают подряд, компьютер не дёргаем. */
const CALM = 140
const SAVE = 400

export class StudySession {
  readonly use
  private readonly boards = new Boards()
  private readonly readings = new Map<number, NonNullable<StudyState['reading']>>()
  /** Куда с развилки ходили в последний раз: «вперёд» ведёт туда же. */
  private readonly latest = new Map<number, number>()
  private asking = new AbortController()
  private saving: ReturnType<typeof setTimeout> | undefined
  private readonly unwatch: () => void

  constructor(study: Study) {
    const tree = restore(study)
    const home = pathTo(tree, tree.tip)[study.at - 1] ?? ROOT
    this.use = create<StudyState>(() => ({
      ...{ study, tree, at: home, home, tool: 'turns', isWide: false, refusal: null },
      ...{ reading: null, isReading: false, hasFailed: false },
    }))
    this.unwatch = useStudyOptions.subscribe((now, before) => {
      if (now.land !== before.land || now.best !== before.best) this.think()
    })
    this.think()
  }
  /** Окно закрыли. */
  close(): void {
    this.unwatch()
    this.asking.abort()
    clearTimeout(this.saving)
    this.save()
  }
  private save(): void {
    const { study, tree } = this.now
    keep(study.id, tree)
  }

  private get now(): StudyState {
    return this.use.getState()
  }
  get board(): Board {
    return this.boardAt(this.now.at)
  }
  boardAt(id: number): Board {
    return this.boards.at(this.now.tree, id)
  }
  /** Каким цветом встанет следующий камень. */
  get color(): Color {
    const { tool, tree, at } = this.now
    return tool === 'B' || tool === 'W' ? tool : turnAt(tree, at)
  }

  /** В партии сделали ход или она кончилась. Кто смотрел на последний ход, увидит и новый. */
  follow(study: Study): void {
    const { tree, at, home, study: before } = this.now
    if (study === before) return
    const isSame = study.moves.length === before.moves.length
    const next = isSame ? tree : follow(tree, study.moves)
    const wasHome = home === tree.tip
    this.use.setState({ study, tree: next, ...(wasHome && { home: next.tip }) })
    // Ту же доску открыли с другого хода.
    if (isSame && study.at !== before.at) this.goTo(pathTo(next, next.tip)[study.at - 1] ?? ROOT)
    else if (at === tree.tip && at !== next.tip) this.goTo(next.tip)
    else if (study.help !== before.help) this.think()
  }

  // Ходы

  readonly press = (point: Point): void => {
    const { tool, tree, at } = this.now
    if (tool === 'letter') return this.change({ tree: letter(tree, at, point) })
    const refusal = this.board.refusal(this.color, point)
    if (refusal) {
      knock(0.2)
      return this.use.setState({ refusal })
    }
    this.play(point)
  }
  readonly play = (point: Point | null): void => {
    const { tree, at } = this.now
    const step = grow(tree, at, { color: this.color, point })
    this.change({ tree: step.tree })
    this.goTo(step.at)
  }
  private change(change: Pick<StudyState, 'tree'>): void {
    this.use.setState(change)
    clearTimeout(this.saving)
    this.saving = setTimeout(() => this.save(), SAVE)
  }
  readonly goTo = (at: number): void => {
    const { tree } = this.now
    for (const id of pathTo(tree, at)) this.latest.set(twigAt(tree, id).parent, id)
    this.use.setState({ at, refusal: null })
    this.think()
  }
  /** Следующий ход той ветки, где были в последний раз. */
  private after(at: number): number | undefined {
    const { kids } = twigAt(this.now.tree, at)
    const latest = this.latest.get(at)
    return latest !== undefined && kids.includes(latest) ? latest : kids[0]
  }
  /** На сколько ходов уйти по своей ветке: Infinity ведёт в самый конец. */
  readonly step = (by: number): void => {
    const { tree, at } = this.now
    let to = at
    for (let left = Math.abs(by); left > 0; left--) {
      const next = by < 0 ? (to === ROOT ? undefined : twigAt(tree, to).parent) : this.after(to)
      if (next === undefined) break
      to = next
    }
    if (to !== at) this.goTo(to)
  }
  readonly beside = (by: 1 | -1): void => {
    const next = besideOf(this.now.tree, this.now.at, by)
    if (next !== null) this.goTo(next)
  }
  readonly erase = (): void => {
    const { tree, at, home } = this.now
    if (!canCut(tree, at)) return
    const { parent } = twigAt(tree, at)
    const next = cut(tree, at)
    this.change({ tree: next })
    if (!next.twigs[home]) this.use.setState({ home: next.tip })
    this.goTo(parent)
  }
  readonly pick = (tool: Tool): void => this.use.setState({ tool, refusal: null })
  readonly widen = (): void => this.use.setState(({ isWide }) => ({ isWide: !isWide }))
  readonly toggle = (name: 'land' | 'best' | 'numbers'): void => {
    const change: Partial<StudyOptions> = { [name]: !useStudyOptions.getState()[name] }
    setStudyOptions(change)
  }

  // Оценка

  /** Спрашивает компьютер о позиции, если его помощь разрешена и включена. */
  readonly think = (): void => {
    this.asking.abort()
    const { study, at, tree } = this.now
    const { land, best } = useStudyOptions.getState()
    const withMoves = best && study.help === 'full'
    if (study.help === 'own' || !(land || withMoves))
      return this.use.setState({ reading: null, isReading: false, hasFailed: false })
    const known = this.readings.get(at)
    if (known && (known.hasMoves || !withMoves))
      return this.use.setState({ reading: known, isReading: false, hasFailed: false })
    this.use.setState({ isReading: true, hasFailed: false, ...(known && { reading: known }) })
    const { signal } = (this.asking = new AbortController())
    const position = { ...study, board: this.board, toMove: turnAt(tree, at) }
    void this.ask(position, { at, withMoves, hasLand: !!known }, signal)
  }
  private async ask(
    position: Parameters<typeof readPosition>[0],
    { at, withMoves, hasLand }: { at: number; withMoves: boolean; hasLand: boolean },
    signal: AbortSignal,
  ): Promise<void> {
    const look = async (hasMoves: boolean) => {
      const reading = { at, hasMoves, value: await readPosition(position, hasMoves, signal) }
      signal.throwIfAborted()
      this.readings.set(at, reading)
      this.use.setState({ reading })
    }
    try {
      await new Promise((done) => setTimeout(done, CALM))
      signal.throwIfAborted()
      // Земля и счёт готовы раньше, чем сравнение ходов: показываем их сразу.
      if (!hasLand) await look(false)
      if (withMoves) await look(true)
      this.use.setState({ isReading: false })
    } catch (error) {
      if (signal.aborted) return
      reportError(error)
      this.use.setState({ reading: null, isReading: false, hasFailed: true })
    }
  }
}
