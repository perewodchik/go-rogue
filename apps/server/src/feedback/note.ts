import type { PlayerKey } from '../accounts/player.ts'

export interface Author {
  key: PlayerKey
  name: string
  login?: string
}
export interface FeedbackNote {
  no: number
  at: number
  page: string
  text: string
  /** Имя файла со снимком. */
  shot: string | null
  by: Author
  ctx: unknown
  done: { at: number; reply: string } | null
}
