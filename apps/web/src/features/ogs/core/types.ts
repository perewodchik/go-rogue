// Сообщения OGS: только поля, которые нам нужны.
// Полное описание: github.com/online-go/goban, src/engine/protocol.
export type Speed = 'blitz' | 'rapid' | 'live'
export interface OgsUser {
  id: number
  name: string
  rank: number
}
export interface OgsPlayer {
  id: number
  username: string
  rank?: number
}
/** x, y, сколько думал, чей камень (1 чёрный, 2 белый), если это не следует из порядка. */
export type RawMove = [x: number, y: number, ms?: number, side?: number | null, more?: unknown]

/** Число это срок в миллисекундах, иначе запас времени и байоёми. */
export type PlayerTime =
  | number
  | {
      thinking_time: number
      periods?: number
      period_time?: number
      block_time?: number
      moves_left?: number
    }
export interface OgsClock {
  black_player_id: number
  white_player_id: number
  black_time?: PlayerTime
  white_time?: PlayerTime
  current_player: number
  last_move: number
  expiration: number
  pause?: { paused?: boolean }
  paused_since?: number
  stone_removal_mode?: boolean
  /** Первый ход: пока идёт отдельный срок. */
  start_mode?: boolean
}
export type OgsPhase = 'play' | 'stone removal' | 'finished'

export interface GameData {
  width: number
  height: number
  komi: number | string
  handicap?: number
  ranked?: boolean
  free_handicap_placement?: boolean
  initial_player?: 'black' | 'white'
  /** Пункты подряд одной строкой. */
  initial_state?: { black?: string; white?: string }
  moves?: RawMove[]
  phase: OgsPhase
  removed?: string
  clock?: OgsClock
  outcome?: string
  winner?: number
  /** Секунды. */
  end_time?: number
  players: { black: OgsPlayer; white: OgsPlayer }
}
export interface UndoRequest {
  move_number: number
  requested_by?: number
}

/** Строка списка «Сейчас играют». */
export interface LiveGame {
  id: number
  width: number
  height: number
  black: OgsPlayer
  white: OgsPlayer
  move_number: number
  rengo?: boolean
  private?: boolean
}
type Range = [from: number, to: number]
interface FischerLimits {
  initial_time_range?: Range
  time_increment_range?: Range
  max_time_range?: Range
}
/** Бот сам пишет, какие доски и часы берёт. */
export interface OgsBot {
  id: number
  username: string
  ranking: number
  config?: {
    hidden?: boolean
    allowed_board_sizes?: 'all' | number | (number | 'all')[]
    allow_unranked?: boolean
  } & { [Key in `allowed_${Speed}_settings`]?: { fischer?: FischerLimits } }
}
