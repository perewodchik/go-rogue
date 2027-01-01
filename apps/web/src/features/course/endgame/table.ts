// Позиции курса «Конец партии». Цены, ответы и доигрывание посчитал curriculum/endgame,
// здесь их поворачивают и меняют цвет.
import { type Color, otherColor } from '@tropa/go'
import { setupOf } from '../shapes/shape.ts'
import positions from './positions.json' with { type: 'json' }

export const SIZE = 9
const COLUMNS = 'ABCDEFGHJ'

/** live: очки ещё есть. dame: ничей пункт. own: своя земля. foe: чужая. */
export type Kind = 'live' | 'dame' | 'own' | 'foe'
export interface Option {
  point: string
  /** Сколько очков теряет на всей доске. */
  loss: number
  kind: Kind
  /** Разница исходов в этом месте: вы первыми или соперник. */
  price?: number
  /** Чьё сэнтэ: моё, соперника. Нет: готэ. */
  sente?: 'mine' | 'theirs'
}
/** Ход без потерь: пункт, ответ соперника (пусто: пас) и следующий узел. Нет узла: считать больше нечего. */
export type Good = [point: string, reply: string, next: number | null]
export interface Node {
  good: Good[]
  /** Ходы с потерей: пункт и очки. */
  bad: [string, number][]
  /** Сколько теряет ход туда, где всё решено. */
  other: number
}
export interface Position {
  /** choose: куда пойти. price: цена места. sente: ответят ли. play: доиграть. */
  ask: 'choose' | 'price' | 'sente' | 'play'
  /** Чей ход. */
  turn: Color
  black: string
  white: string
  /** На сколько впереди чёрные по территории, если первыми пойдут чёрные и если белые. */
  leads: [black: number, white: number]
  options?: Option[]
  price?: {
    /** Пункты места. */
    points: string
    /** Разница двух исходов. */
    gap: number
    black: string
    white: string
  }
  sente?: {
    point: string
    isSente: boolean
    /** Сколько соперник потеряет ещё, если не ответит. */
    due: number
    line: string
  }
  tree?: Node[]
  /** Лучшая игра с этого места. */
  line: string
}
const LIST = positions as unknown as Record<string, Position>

/** isSwapped меняет цвета, turn поворачивает: 0–7, четыре стороны и отражение каждой. */
export interface Look {
  position: string
  isSwapped?: boolean
  turn?: number
}
export const split = (points: string): string[] => points.split(' ').filter(Boolean)

function turnName(name: string, turn: number): string {
  if (!name || name === '-') return name
  const last = SIZE - 1
  let [x, y] = [COLUMNS.indexOf(name[0]!), SIZE - Number(name.slice(1))]
  if (turn & 1) x = last - x
  if (turn & 2) y = last - y
  const [a, b] = turn & 4 ? [y, x] : [x, y]
  return `${COLUMNS[a]}${SIZE - b}`
}
export function positionOf({ position, isSwapped = false, turn = 0 }: Look): Position {
  const found = LIST[position]
  if (!found) throw new Error(`Нет такой позиции: ${position}`)
  const one = (name: string) => turnName(name, turn)
  const all = (points: string) => split(points).map(one).join(' ')
  const [black, white] = [all(found.black), all(found.white)]
  const [first, second] = found.leads
  const { price, sente, options, tree } = found
  const lines = price && [all(price.black), all(price.white)]
  return {
    ask: found.ask,
    turn: isSwapped ? otherColor(found.turn) : found.turn,
    ...(isSwapped
      ? { black: white, white: black, leads: [-second, -first] }
      : { black, white, leads: [first, second] }),
    line: all(found.line),
    ...(options && { options: options.map((own) => ({ ...own, point: one(own.point) })) }),
    ...(price && {
      price: {
        ...price,
        points: all(price.points),
        black: lines![isSwapped ? 1 : 0]!,
        white: lines![isSwapped ? 0 : 1]!,
      },
    }),
    ...(sente && { sente: { ...sente, point: one(sente.point), line: all(sente.line) } }),
    ...(tree && {
      tree: tree.map(({ good, bad, other }) => ({
        good: good.map(([point, reply, next]): Good => [one(point), one(reply), next]),
        bad: bad.map(([point, loss]): [string, number] => [one(point), loss]),
        other,
      })),
    }),
  }
}
/** Расстановка. first: чей ход, обычно того, кто ходит в позиции. */
export const boardOf = ({ black, white, turn }: Position, first: Color = turn): string =>
  setupOf(split(black), split(white), first)

/** Стороны по очереди, цвет через раз: запоминается мысль, а не место на доске. */
const TURNS = [3, 5, 6, 1, 7, 2, 4, 0]
export const lookFor = (position: string, round: number): Look => ({
  position,
  turn: TURNS[round % TURNS.length]!,
  isSwapped: round % 2 === 0,
})
export const POSITION_NAMES = Object.keys(LIST)
