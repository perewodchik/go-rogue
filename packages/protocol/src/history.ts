import type { Color, Point } from '@tropa/go'
import type { GameResult, Stones } from './game.ts'
import type { Phrase } from './state.ts'

export type HistoryKind = 'bot' | 'friend' | 'guest' | 'ogs' | 'fox' | 'sgf'
export type Words = string | Phrase

/** Игрок в записи. rank числом бывает у OGS. */
export interface RecordPlayer {
  name: Words
  rank?: Words | number
}
/** Запись ходов: пары «цвет, пункт», пас это null. */
export interface GameRecord {
  komi: number | null
  me: Color | null
  setup: Stones
  log: [Color, Point | null][]
  black?: RecordPlayer
  white?: RecordPlayer
}

export interface HistoryItem {
  id: string
  kind: HistoryKind
  at: number
  who: string
  won: boolean | null
  n: number
  me: Color | null
  len: number
  /** Камни в конце партии, пункты подряд одной строкой: для маленькой картинки. */
  pos: { b: string; w: string } | null
  /** Партию можно открыть. */
  rec: boolean
  /** Партия по ссылке. */
  face?: string | null
  result?: GameResult
  gone?: boolean
  /** Партия с персонажем, с OGS или из файла. */
  foe?: string
  sum?: Words
  url?: string
}

/** Запись по ссылке: то же, но с ходами и с тем, чья она. */
export type OpenRecord = Omit<HistoryItem, 'rec'> & {
  rec: GameRecord
  by: { name: string; face: string } | null
  mine: boolean
}

/** Что присылает браузер. Сервер берёт только понятное ему, поэтому поля необязательны. */
export interface HistoryNote {
  id?: string
  kind: 'bot' | 'ogs' | 'fox' | 'sgf'
  n: number
  at?: number
  who?: string
  foe?: string
  won?: boolean | null
  sum?: Words
  me?: Color | null
  url?: string
  ogs?: number
  live?: string
  rec?: unknown
}
