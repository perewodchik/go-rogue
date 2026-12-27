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
/** Реплика за доской. body бывает и разбором, такие пропускаем. */
export interface OgsLine {
  channel: string
  line: { chat_id: string; player_id: number; username: string; date: number; body: unknown }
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
export type Range = [from: number, to: number]
interface FischerLimits {
  initial_time_range?: Range
  time_increment_range?: Range
  max_time_range?: Range
}
/** Какие часы бот согласен поставить. */
export interface ClockLimits {
  fischer?: FischerLimits
  byoyomi?: { main_time_range: Range; period_time_range: Range; periods_range: Range }
  simple?: { per_move_time_range: Range }
}
export type Pace = Speed | 'correspondence'
/** Часы партии, в секундах. */
export interface OgsTime {
  system: string
  time_control: string
  speed?: Pace
  pause_on_weekends?: boolean
  initial_time?: number
  time_increment?: number
  max_time?: number
  main_time?: number
  period_time?: number
  periods?: number
  stones_per_period?: number
  total_time?: number
  per_move?: number
}
type BoardSizes = 'all' | 'square' | number | (number | 'all')[] | { width_range: Range; height_range: Range }
/** Бот сам пишет, какие доски и часы берёт. */
export interface OgsBot {
  id: number
  username: string
  ranking: number
  'icon-url'?: string
  config?: {
    /** 0: бот ничего о себе не сказал. */
    _config_version?: number
    hidden?: boolean
    decline_new_challenges?: boolean
    allowed_time_control_systems?: string[]
    allowed_board_sizes?: BoardSizes
    allow_ranked?: boolean
    allow_unranked?: boolean
    allow_ranked_handicap?: boolean
    allow_unranked_handicap?: boolean
    /** С кем играет на рейтинг, например ['30k', '9p']. */
    allowed_rank_range?: [string, string]
  } & { [Key in `allowed_${Pace}_settings`]?: ClockLimits }
}
