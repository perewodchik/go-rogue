// Урок показывает доску целиком. Материалы нарисованы на 19×19, хотя речь об одном углу или стороне:
// такую позицию переносим на 13×13. Край остаётся краем, угол углом, а середина серединой.
import { coordsOf, type Point, pointAt } from '@tropa/go'
import { linesOf, localView } from './local-view.ts'
import type { Diagram, LessonStep, MoveText } from './types.ts'

const BIG = 19
export const SMALL = 13
/** До третьей линии расстояние до края важно, его не меняем. Четвёртую держим, если хватает места. */
const NEAR = 2
/** Столько пустых линий остаётся между двумя примерами на одной доске. */
const BETWEEN = 3

/** Уроки, где размер самой доски и есть тема: углы, стороны и центр, линии. */
const ABOUT_BIG_BOARD = new Set(['3.27', '3.28'])
/** Отдельные шаги, считая с нуля. */
const SPECIAL: Record<string, Record<number, 'big' | 'part' | 'pair'>> = {
  // Два примера рядом: двигаем их ближе друг к другу.
  '0.04': { 0: 'pair' },
  // Ближе друг к другу не поставить: у самого края разрезающий камень погибает.
  '0.11': { 1: 'big' },
  // Урок о том, как читать кусок доски. Здесь он и нужен.
  '0.14': { 2: 'part' },
  // Лестница через всю доску.
  '1.01': { 1: 'big' },
}

type Shift = (at: number) => number

export function onWholeBoard<Step extends LessonStep>(step: Step, lesson: string, index: number): Step {
  const how = SPECIAL[lesson]?.[index]
  const { position } = step
  // Счёт зависит от каждого пункта: доску не меняем и не обрезаем.
  if (step.kind === 'count' || position.parts || position.count) return step
  if (how === 'part') return { ...step, position: { ...position, part: true } }
  if (position.size !== BIG || how === 'big' || ABOUT_BIG_BOARD.has(lesson)) return step
  const points = pointsOf(step).map(coordsOf)
  const along = (axis: 0 | 1) =>
    shiftOf(
      points.map((point) => point[axis]),
      !!position.fragment,
      how === 'pair',
    )
  const [x, y] = [along(0), along(1)]
  if (x && y) return moved(step, x, y)
  const window = localView(step, lesson, index)
  return window ? { ...step, position: { ...position, window } } : step
}

/** Все пункты шага: камни, ходы, другие решения, буквы и метки. */
export function pointsOf(step: LessonStep): Point[] {
  const { black, white, moves, labels, marks } = step.position
  const lines = step.kind === 'solve' ? linesOf(step) : step.kind === 'choice' ? [step.before] : []
  const played = [moves, ...lines].flat().map((move) => move.slice(1))
  return [...black, ...white, ...Object.keys(labels), ...marks, ...played.filter((point) => point !== '--')]
}

/** Куда сдвинуть одну сторону. null: на малую доску не помещается. */
function shiftOf(values: number[], isFragment: boolean, isPair: boolean): Shift | null {
  if (!values.length) return null
  const [from, to] = [Math.min(...values), Math.max(...values)]
  const last = SMALL - 1
  const less = BIG - SMALL
  if (isPair && to - from >= last - 1) return together(values)
  const isNear = (lines: number) => [from <= lines, to >= BIG - 1 - lines] as const
  const [low, high] = isFragment ? [false, false] : isNear(NEAR)
  const [nearLow, nearHigh] = isFragment ? [false, false] : isNear(NEAR + 1)
  // У дальнего края остаётся хотя бы одна свободная линия: дыхания те же.
  if (nearLow && !high && to < last) return (at) => at
  if (nearHigh && !low && from > less) return (at) => at - less
  if (low || high || to - from > last - 2) return null
  const by = Math.floor((last - to - from) / 2)
  return (at) => at + by
}

/** Два примера: самый широкий пустой промежуток между ними становится узким. */
function together(values: number[]): Shift {
  const lines = [...new Set(values)].sort((a, b) => a - b)
  const gaps = lines.slice(1).map((line, i) => line - lines[i]!)
  const wide = Math.max(...gaps)
  const second = lines[gaps.indexOf(wide) + 1]!
  const cut = wide - 1 - BETWEEN
  const [from, to] = [lines[0]!, lines.at(-1)! - cut]
  const by = Math.floor((SMALL - 1 - to - from) / 2)
  return (at) => at + by - (at >= second ? cut : 0)
}

function moved<Step extends LessonStep>(step: Step, x: Shift, y: Shift): Step {
  const point = (at: Point): Point => {
    const [column, row] = coordsOf(at)
    return pointAt(x(column), y(row))
  }
  const line = (moves: MoveText[]) =>
    moves.map((move): MoveText =>
      move.endsWith('--') ? move : (`${move[0]}${point(move.slice(1))}` as MoveText),
    )
  const { fragment: _, ...position } = step.position
  const small: Diagram = {
    ...position,
    size: SMALL,
    black: position.black.map(point),
    white: position.white.map(point),
    moves: line(position.moves),
    labels: Object.fromEntries(Object.entries(position.labels).map(([at, text]) => [point(at), text])),
    marks: position.marks.map(point),
  }
  const same = { ...step, position: small }
  if (same.kind === 'solve')
    return {
      ...same,
      line: line(same.line),
      alternatives: same.alternatives.map(line),
      ...(same.wrong && { wrong: same.wrong.map(({ line: moves, why }) => ({ line: line(moves), why })) }),
    }
  if (same.kind === 'choice') return { ...same, before: line(same.before) }
  return same.kind === 'dead' ? { ...same, dead: same.dead.map(point) } : same
}
