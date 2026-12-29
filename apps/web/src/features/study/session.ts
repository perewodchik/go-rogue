// Один анализ: дерево ходов, место в нём и инструмент. Экран его только показывает.
import type { Board, Color, Point, Refusal } from '@tropa/go'
import { create } from 'zustand'
import { knock } from '../../model/index.ts'
import type { Study } from '../../table/index.ts'
import { besideOf } from './map.ts'
import { setStudyOptions, type StudyOptions, useStudyOptions } from './options.ts'
import { keep, restore } from './saved.ts'
import { NO_THOUGHTS, Thinker, type Thoughts } from './thinker.ts'
import {
  annotate,
  Boards,
  canCut,
  cut,
  follow,
  grow,
  isOver,
  letter,
  pathTo,
  ROOT,
  type Tree,
  turnAt,
  twigAt,
} from './tree.ts'

/** turns: цвета по очереди. B и W: всегда этот цвет. letter: буквы вместо камней. */
export type Tool = 'turns' | Color | 'letter'
export interface StudyState extends Thoughts {
  study: Study
  tree: Tree
  at: number
  /** Откуда начали: сюда возвращает «К исходной позиции». */
  home: number
  tool: Tool
  /** Вырезку раскрыли до всей доски. */
  isWide: boolean
  /** Почему камень не встал. */
  refusal: Refusal | null
  /** Что было до «Стереть». Живёт до следующего действия. */
  erased: { tree: Tree; at: number } | null
}
const SAVE = 400

export class StudySession {
  readonly use
  private readonly boards = new Boards()
  /** Куда с развилки ходили в последний раз: «вперёд» ведёт туда же. */
  private readonly latest = new Map<number, number>()
  private readonly thinker: Thinker
  private saving: ReturnType<typeof setTimeout> | undefined
  private readonly unwatch: () => void

  constructor(study: Study) {
    const tree = restore(study)
    const home = pathTo(tree, tree.tip)[study.at - 1] ?? ROOT
    this.use = create<StudyState>(() => ({
      ...{ study, tree, at: home, home, tool: 'turns', isWide: false, refusal: null, erased: null },
      ...NO_THOUGHTS,
    }))
    this.thinker = new Thinker(this.use, {
      boardAt: (id) => this.boardAt(id),
      turnAt: (id) => turnAt(this.now.tree, id),
      isOver: (id) => isOver(this.now.tree, id),
    })
    this.unwatch = useStudyOptions.subscribe((now, before) => {
      if (now.land !== before.land || now.best !== before.best) this.think()
    })
    this.think()
  }
  /** Окно закрыли. */
  close(): void {
    this.unwatch()
    this.thinker.stop()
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
  /** Партия на доске кончилась: ходить больше нельзя. */
  get isOver(): boolean {
    return isOver(this.now.tree, this.now.at)
  }
  /** Ветка, по которой сейчас ходят, от начала до конца. */
  get line(): readonly number[] {
    const { tree, at } = this.now
    const line = [ROOT, ...pathTo(tree, at)]
    for (let next = this.after(at); next !== undefined; next = this.after(next)) line.push(next)
    return line
  }

  /** В партии сделали ход или она кончилась. Кто смотрел на последний ход, увидит и новый. */
  follow(study: Study): void {
    const { tree, at, home, study: before } = this.now
    if (study === before) return
    const isSame = study.moves.length === before.moves.length
    const next = isSame ? tree : follow(tree, study.moves)
    const wasHome = home === tree.tip
    this.use.setState({ study, tree: next, erased: null, ...(wasHome && { home: next.tip }) })
    // Ту же доску открыли с другого хода.
    if (isSame && study.at !== before.at) this.goTo(pathTo(next, next.tip)[study.at - 1] ?? ROOT)
    else if (at === tree.tip && at !== next.tip) this.goTo(next.tip)
    else if (study.help !== before.help) this.think()
  }

  // Ходы

  readonly press = (point: Point): void => {
    const { tool, tree, at } = this.now
    if (tool === 'letter') return this.change(letter(tree, at, point))
    if (this.isOver) return knock(0.2)
    const refusal = this.board.refusal(this.color, point)
    if (refusal) {
      knock(0.2)
      return this.use.setState({ refusal })
    }
    this.play(point)
  }
  readonly play = (point: Point | null): void => {
    if (this.isOver) return
    const { tree, at } = this.now
    const step = grow(tree, at, { color: this.color, point })
    this.change(step.tree)
    this.goTo(step.at)
  }
  /** Ходит компьютер. */
  readonly answer = async (): Promise<void> => {
    if (this.isOver) return
    const { at } = this.now
    const point = await this.thinker.bestMove()
    if (point !== undefined && at === this.now.at) this.play(point)
  }
  readonly note = (text: string): void => this.change(annotate(this.now.tree, this.now.at, text))
  private change(tree: Tree): void {
    this.use.setState({ tree, erased: null })
    clearTimeout(this.saving)
    this.saving = setTimeout(() => this.save(), SAVE)
  }
  readonly goTo = (at: number): void => {
    const { tree, hasGraph } = this.now
    for (const id of pathTo(tree, at)) this.latest.set(twigAt(tree, id).parent, id)
    this.use.setState({ at, refusal: null, erased: null })
    this.think()
    if (hasGraph) this.thinker.count(this.line)
  }
  /** Следующий ход той ветки, где были в последний раз. */
  private after(at: number): number | undefined {
    const { kids } = twigAt(this.now.tree, at)
    const latest = this.latest.get(at)
    return latest !== undefined && kids.includes(latest) ? latest : kids[0]
  }
  /** На сколько ходов уйти по своей ветке: Infinity ведёт в самый конец. */
  readonly step = (by: number): void => {
    const { at } = this.now
    const { line } = this
    const to = line[Math.max(0, Math.min(line.length - 1, line.indexOf(at) + by))]!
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
    this.change(next)
    if (!next.twigs[home]) this.use.setState({ home: next.tip })
    this.goTo(parent)
    this.use.setState({ erased: { tree, at } })
  }
  readonly bringBack = (): void => {
    const { erased } = this.now
    if (!erased) return
    this.change(erased.tree)
    this.goTo(erased.at)
  }

  // Вид и помощь

  readonly pick = (tool: Tool): void => this.use.setState({ tool, refusal: null })
  readonly widen = (): void => this.use.setState(({ isWide }) => ({ isWide: !isWide }))
  readonly toggle = (name: 'land' | 'best' | 'numbers'): void => {
    const change: Partial<StudyOptions> = { [name]: !useStudyOptions.getState()[name] }
    setStudyOptions(change)
  }
  readonly think = (): void => this.thinker.think()
  /** График счёта по всей ветке. */
  readonly drawGraph = (): void => {
    this.use.setState({ hasGraph: true, hasFailed: false })
    this.thinker.count(this.line)
  }
}
