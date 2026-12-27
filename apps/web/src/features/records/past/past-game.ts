// Законченная партия с чужого сервера: одинаково для Fox и OGS.
import type { Color } from '@tropa/go'
import type { RecordPlayer, Words } from '@tropa/protocol'

export type PastServer = 'fox' | 'ogs'

export interface PastGame {
  id: string
  n: number
  komi: number | null
  players: Record<Color, RecordPlayer & { name: string; icon?: string }>
  result: Words
  /** null: ничья или партию не засчитали. */
  winner: Color | null
  at: number
  /** Сколько ходов. null: сервер не сказал. */
  count: number | null
  /** Страница партии. */
  url?: string
}
export interface PastPage {
  /** Ник так, как его пишет сам сервер. */
  name: string
  games: PastGame[]
  /** Откуда продолжать. null: это всё. */
  more: string | null
}
export interface PastSource {
  page(name: string, after: string | null): Promise<PastPage>
  /** С чего начать, если номер игрока известен: искать его по нику не придётся. */
  first(id: number): string
  /** Запись партии в SGF. */
  record(id: string): Promise<string>
}
