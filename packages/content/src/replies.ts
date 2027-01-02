// Ответы соперника на неверные ходы в задачах. Их заранее прочитал KataGo: npm run replies.
import { type Color, coordsOf, otherColor, type Point, pointAt } from '@tropa/go'

/**
 * lost: ваши камни погибают. saved: чужие спасаются.
 * less: ход просто слабее. fine: на всей доске он не хуже, но задачу не решает.
 */
export type Harm = 'lost' | 'saved' | 'less' | 'fine'
export interface Reply {
  point: Point | null
  harm: Harm
}
/** Позиция → неверный ход → ответ. Звёздочка: любой другой ход. Буква впереди говорит, чем он плох. */
type Book = Record<string, Record<string, string>>

const HARM: Record<string, Harm> = { l: 'lost', s: 'saved', o: 'less', f: 'fine' }

interface Stones {
  black: readonly Point[]
  white: readonly Point[]
}
/** Короткое имя позиции. Поменяли задачу: имя другое, и старый ответ к ней не подойдёт. */
export function positionKey({ black, white }: Stones, turn: Color): string {
  const text = `${turn} ${[...black].sort().join('')} ${[...white].sort().join('')}`
  let [a, b] = [0x811c9dc5, 0x1000193]
  for (let i = 0; i < text.length; i++) {
    a = Math.imul(a ^ text.charCodeAt(i), 0x1000193)
    b = Math.imul(b ^ text.charCodeAt(i), 0x5bd1e995)
  }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36)
}

let loading: Promise<Book> | undefined
const load = (): Promise<Book> =>
  (loading ??= import('./data/replies.json', { with: { type: 'json' } }).then(
    (file) => file.default as Book,
    (error) => {
      loading = undefined
      throw error
    },
  ))

/** Восемь поворотов и отражений доски, у каждого обратный. */
const TURNS = Array.from({ length: 8 }, (_, turn) => {
  const flip = (size: number, x: number, y: number) =>
    [turn & 1 ? size - 1 - x : x, turn & 2 ? size - 1 - y : y] as const
  return {
    there: (point: Point, size: number): Point => {
      const [x, y] = flip(size, ...coordsOf(point))
      return turn & 4 ? pointAt(y, x) : pointAt(x, y)
    },
    back: (point: Point, size: number): Point => {
      const [x, y] = coordsOf(point)
      return pointAt(...(turn & 4 ? flip(size, y, x) : flip(size, x, y)))
    },
  }
})

/**
 * Чем соперник накажет ход. null: об этой позиции ничего не записано.
 * В подборках задачи повёрнуты и с другими цветами, поэтому ищем позицию во всех видах.
 */
export async function replyTo(
  { size, black, white }: Stones & { size: number },
  turn: Color,
  move: Point,
): Promise<Reply | null> {
  const book = await load().catch(() => null)
  if (!book) return null
  for (const swaps of [false, true])
    for (const { there, back } of TURNS) {
      const [mine, other] = [black, white].map((side) => side.map((point) => there(point, size))) as [
        Point[],
        Point[],
      ]
      const stones = swaps ? { black: other, white: mine } : { black: mine, white: other }
      const known = book[positionKey(stones, swaps ? otherColor(turn) : turn)]
      if (!known) continue
      // Общего ответа нет, когда и пропустить ход здесь не страшно.
      const text = known[there(move, size)] ?? known['*'] ?? 'f'
      const point = text.slice(1)
      return { harm: HARM[text[0]!]!, point: point ? back(point, size) : null }
    }
  return null
}
