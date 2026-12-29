// Дерево строками: в хранилище браузера и в файле SGF.
import type { Color, Move, Point } from '@tropa/go'
import { follow, plant, ROOT, type Tree, type Twig, twigAt } from './tree.ts'

export interface PackedTree {
  /** «Откуда:Bdd», а у хода партии «Откуда!Bdd». Первый узел это начальная позиция, его здесь нет. */
  twigs: string[]
  letters: Record<number, Record<Point, string>>
  /** Нет в записях, сделанных раньше заметок. */
  notes?: Record<number, string>
  tip: number
}

/** Стёртые узлы выпадают, остальные получают номера подряд. */
export function pack(tree: Tree, at: number): PackedTree & { at: number } {
  const ids = tree.twigs.flatMap((twig, id) => (twig ? [id] : []))
  const numbers = new Map(ids.map((id, i) => [id, i]))
  const letters: PackedTree['letters'] = {}
  const notes: Record<number, string> = {}
  for (const id of ids) {
    const { letters: own, note } = twigAt(tree, id)
    if (note) notes[numbers.get(id)!] = note
    if (own && Object.keys(own).length) letters[numbers.get(id)!] = { ...own }
  }
  return {
    twigs: ids.slice(1).map((id) => {
      const { parent, move, isGiven } = twigAt(tree, id)
      return `${numbers.get(parent)}${isGiven ? '!' : ':'}${move!.color}${move!.point ?? ''}`
    }),
    ...{ letters, notes, tip: numbers.get(tree.tip)!, at: numbers.get(at)! },
  }
}

const TWIG = /^(\d+)([!:])([BW])([a-s]{2})?$/
/** null: запись испорчена. */
export function unpack(
  { twigs: lines, letters, notes = {}, tip }: PackedTree,
  { setup, turn }: Pick<Tree, 'setup' | 'turn'>,
): Tree | null {
  const twigs: Twig[] = [{ parent: ROOT, move: null, kids: [] }]
  for (const line of lines) {
    const found = TWIG.exec(line)
    const parent = Number(found?.[1])
    // Узел всегда записан после того, из которого вырос.
    if (!found || !twigs[parent]) return null
    twigs[parent] = { ...twigs[parent], kids: [...twigs[parent].kids, twigs.length] }
    const move = { color: found[3] as Color, point: found[4] ?? null }
    twigs.push({ parent, move, kids: [], ...(found[2] === '!' && { isGiven: true }) })
  }
  for (const [id, own] of Object.entries(letters)) {
    const twig = twigs[Number(id)]
    if (twig) twigs[Number(id)] = { ...twig, letters: own }
  }
  for (const [id, note] of Object.entries(notes)) {
    const twig = twigs[Number(id)]
    if (twig) twigs[Number(id)] = { ...twig, note }
  }
  return twigs[tip] ? { setup, turn, twigs, tip } : null
}

/** Столько ходов в партии ещё могли вернуть, пока окно было закрыто. */
const TAKEN_BACK = 6
/** Партия, которая сейчас на доске, продолжает сохранённую. Нет: под тем же именем уже другая. */
export function resume(saved: Tree, moves: readonly Move[]): Tree {
  let same = 0
  let at = ROOT
  for (const { color, point } of moves) {
    const next = twigAt(saved, at).kids.find((kid) => {
      const { move, isGiven } = twigAt(saved, kid)
      return isGiven && move!.color === color && move!.point === point
    })
    if (next === undefined) break
    at = next
    same++
  }
  let known = 0
  for (let id = saved.tip; id !== ROOT; id = twigAt(saved, id).parent) known++
  return known - same > TAKEN_BACK ? plant(saved.setup, saved.turn, moves) : follow(saved, moves)
}

/** Порядок ходов на развилке в записи: первой идёт сама партия, поэтому её покажет любая программа. */
export function sgfOf(tree: Tree, komi: number | null): string {
  const { setup, turn } = tree
  const list = (name: string, points: readonly Point[]) =>
    points.length ? name + points.map((point) => `[${point}]`).join('') : ''
  const own = (id: number) => {
    const { move, letters = {}, note } = twigAt(tree, id)
    const said = note ? `C[${note.replace(/[\\\]]/g, '\\$&')}]` : ''
    const named = Object.entries(letters).map(([point, text]) => `[${point}:${text}]`)
    return (
      (move ? `;${move.color}[${move.point ?? ''}]` : '') + (named.length ? `LB${named.join('')}` : '') + said
    )
  }
  const lineFrom = (id: number): string => {
    let text = own(id)
    let { kids } = twigAt(tree, id)
    while (kids.length === 1) {
      text += own(kids[0]!)
      kids = twigAt(tree, kids[0]!).kids
    }
    return text + kids.map((kid) => `(${lineFrom(kid)})`).join('')
  }
  const head = `;GM[1]FF[4]CA[UTF-8]AP[Tropa]SZ[${setup.size}]${komi === null ? '' : `KM[${komi}]`}`
  return `(${head}${list('AB', setup.black)}${list('AW', setup.white)}PL[${turn}]${lineFrom(ROOT)})`
}
