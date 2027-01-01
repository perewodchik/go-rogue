// Ответы соперника на неверные ходы в задачах. Их заранее прочитал KataGo: npm run replies.
import type { Color, Point } from '@tropa/go'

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

/** Чем соперник накажет ход. null: об этой позиции ничего не записано. */
export async function replyTo(stones: Stones, turn: Color, move: Point): Promise<Reply | null> {
  const book = await load().catch(() => null)
  const known = book?.[positionKey(stones, turn)]
  if (!known) return null
  // Общего ответа нет, когда и пропустить ход здесь не страшно.
  const text = known[move] ?? known['*'] ?? 'f'
  return { harm: HARM[text[0]!]!, point: text.slice(1) || null }
}
