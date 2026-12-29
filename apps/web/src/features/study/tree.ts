// Дерево ходов: партия или рисунок это главная ветка, всё остальное поставил человек.
// Номера узлов не повторяются, а сами узлы не меняются: снятая ветка оставляет пустое место.
import { Board, type Color, type Move, otherColor, type Point, type Position } from '@tropa/go'

export interface Twig {
  parent: number
  /** Нет только у начальной позиции. */
  move: Move | null
  kids: readonly number[]
  /** Ход самой партии: стереть его нельзя. */
  isGiven?: boolean
  letters?: Readonly<Record<Point, string>>
  /** Что человек записал об этом ходе. */
  note?: string
}
export interface Tree {
  setup: Position
  /** Чей ход в начальной позиции. */
  turn: Color
  twigs: readonly (Twig | null)[]
  /** Последний ход партии. */
  tip: number
}
export const ROOT = 0

export const twigAt = (tree: Tree, id: number): Twig => tree.twigs[id]!
const isSame = (one: Move | null, other: Move | null) =>
  one?.color === other?.color && one?.point === other?.point

function put(tree: Tree, id: number, twig: Twig | null): Tree {
  const twigs = tree.twigs.slice()
  twigs[id] = twig
  return { ...tree, twigs }
}

/** Ход после узла. Такой там уже есть: второй раз не добавляем. */
export function grow(tree: Tree, at: number, move: Move): { tree: Tree; at: number } {
  const from = twigAt(tree, at)
  const known = from.kids.find((kid) => isSame(twigAt(tree, kid).move, move))
  if (known !== undefined) return { tree, at: known }
  const id = tree.twigs.length
  const grown = put(tree, id, { parent: at, move, kids: [] })
  return { tree: put(grown, at, { ...from, kids: [...from.kids, id] }), at: id }
}

/** Ведёт главную ветку по ходам партии. Ходы, которые вернули назад, остаются веткой. */
export function follow(tree: Tree, moves: readonly Move[]): Tree {
  let next = tree
  let at = ROOT
  for (const move of moves) {
    const step = grow(next, at, move)
    const { kids } = twigAt(step.tree, at)
    next = put(step.tree, at, {
      ...twigAt(step.tree, at),
      kids: [step.at, ...kids.filter((kid) => kid !== step.at)],
    })
    next = put(next, step.at, { ...twigAt(next, step.at), isGiven: true })
    at = step.at
  }
  return { ...next, tip: at }
}

export const plant = (setup: Position, turn: Color, moves: readonly Move[]): Tree =>
  follow({ setup, turn, twigs: [{ parent: ROOT, move: null, kids: [] }], tip: ROOT }, moves)

/** Узлы от первого хода до этого. */
export function pathTo(tree: Tree, id: number): number[] {
  const path: number[] = []
  for (let at = id; at !== ROOT; at = twigAt(tree, at).parent) path.push(at)
  return path.reverse()
}

export function turnAt(tree: Tree, id: number): Color {
  const { move } = twigAt(tree, id)
  return move ? otherColor(move.color) : tree.turn
}

/** Два паса подряд: партия кончилась, дальше только назад. */
export function isOver(tree: Tree, id: number): boolean {
  const { move, parent } = twigAt(tree, id)
  return !!move && !move.point && twigAt(tree, parent).move?.point === null
}

/** Можно ли стереть: сам ход и всё, что после него, поставил человек. */
export const canCut = (tree: Tree, id: number): boolean =>
  id !== ROOT && !twigAt(tree, id).isGiven && twigAt(tree, id).kids.every((kid) => canCut(tree, kid))

/** Стирает ход и всё, что после него. */
export function cut(tree: Tree, id: number): Tree {
  const { parent } = twigAt(tree, id)
  const twigs = tree.twigs.slice()
  const clear = (at: number) => {
    twigAt(tree, at).kids.forEach(clear)
    twigs[at] = null
  }
  clear(id)
  const from = twigAt(tree, parent)
  twigs[parent] = { ...from, kids: from.kids.filter((kid) => kid !== id) }
  return { ...tree, twigs }
}

const LETTERS = 'ABCDEFGHJKLMNOPQRSTUVWXYZ'
/** Ставит на пункт следующую свободную букву или убирает ту, что есть. */
export function letter(tree: Tree, id: number, point: Point): Tree {
  const twig = twigAt(tree, id)
  const { [point]: known, ...rest } = twig.letters ?? {}
  if (known) return put(tree, id, { ...twig, letters: rest })
  const used = new Set(Object.values(rest))
  const free = [...LETTERS].find((text) => !used.has(text))
  return free ? put(tree, id, { ...twig, letters: { ...rest, [point]: free } }) : tree
}

/** Заметка к ходу. Пустая стирается. */
export function annotate(tree: Tree, id: number, text: string): Tree {
  const { note: _, ...twig } = twigAt(tree, id)
  return put(tree, id, text.trim() ? { ...twig, note: text } : twig)
}

/** Есть ли здесь что-то своё: чужую партию без веток хранить незачем. */
export const isTouched = (tree: Tree): boolean =>
  tree.twigs.some((twig, id) => twig && ((id !== ROOT && !twig.isGiven) || isNoted(twig)))
/** Есть буквы или заметка. */
export const isNoted = ({ letters = {}, note }: Twig): boolean => !!note || Object.keys(letters).length > 0

/** Доски после каждого узла. Ходы узла не меняются, поэтому считаем каждую один раз. */
export class Boards {
  private readonly known = new Map<number, Board>()

  at(tree: Tree, id: number): Board {
    const ready = this.known.get(id)
    if (ready) return ready
    let board = Board.from(tree.setup)
    for (const step of [ROOT, ...pathTo(tree, id)]) {
      const known = this.known.get(step)
      const { move } = twigAt(tree, step)
      if (!known) {
        board = board.copy()
        if (move) board.force(move)
        this.known.set(step, board)
      } else board = known
    }
    return board
  }
}
