// Партия по ссылке. Имена полей короткие, как в базе:
// менять их нельзя, пока живы старые партии.
import type { Color, Counting, Point } from '@tropa/go'
import type { ErrorBody } from './errors.ts'

/** day: сутки на каждый ход. */
export type ClockKind = 'none' | 'day' | '10+5' | '20+10'
export type Phase = 'wait' | 'play' | 'score' | 'end'
export interface WireMove {
  c: Color
  /** null это пас. */
  p: Point | null
}
export interface Stones {
  b: Point[]
  w: Point[]
}

export interface Seat {
  name: string
  face: string
  /** gone: аккаунт удалён. */
  kind: 'user' | 'guest' | 'gone'
  /** Сейчас за доской. */
  on: boolean
}

export interface SideCount {
  land: number
  /** Камни на доске, а по японским правилам пленники. */
  st: number
  komi: number
  all: number
}
export type GameResult =
  | { winner: Color | null; by: 'score'; diff: number; count: Record<Color, SideCount> }
  | { winner: Color; by: 'time' | 'resign' }
  | { winner: null; by: 'cancel' }

export interface GameClock {
  kind: Exclude<ClockKind, 'none'>
  /** Добавка за ход, мс. */
  inc: number
  B: number
  W: number
  /** Чьё время идёт. */
  run: Color | null
  since: number
  /** Время сервера в момент ответа: часы на экране считают от него. */
  now: number
}

export interface TalkLine {
  c: Color
  t: string
  at: number
  /** На каком ходу сказано. */
  k: number
}

/** Партия глазами того, кто спросил. */
export interface GameView {
  /** Растёт всегда: опоздавший ответ не затрёт на экране более новый. */
  v: number
  id: string
  n: number
  komi: number
  /** territory: японские правила, area: китайские. */
  counting: Counting
  handicap: number
  /** Цвет хозяина, «?» это жребий. */
  color: Color | '?'
  setup: Stones
  moves: WireMove[]
  phase: Phase
  turn: Color | null
  players: Record<Color, Seat | null>
  host: Seat
  dead: Point[]
  /** Номер отметок мёртвых: согласие действует только на те, что человек видел. */
  marks: number
  agreed: Record<Color, boolean>
  undo: { by: Color; to: number } | null
  canUndo: boolean
  clock: GameClock | null
  result: GameResult | null
  talk: TalkLine[]
  /** Партия, которую предложили сыграть ещё. */
  next: string | null
  watching: number
  started: number
  ended: number
  you: Color | null
  mine: boolean
  /** Можно сесть за доску. */
  free: boolean
  /** Это продолжение: место ждёт того же соперника. */
  again: boolean
}

/** Строка в списке «Мои партии». */
export type GameBrief = Pick<
  GameView,
  | 'id'
  | 'n'
  | 'komi'
  | 'counting'
  | 'handicap'
  | 'color'
  | 'phase'
  | 'you'
  | 'mine'
  | 'again'
  | 'turn'
  | 'players'
  | 'host'
> & {
  clock: ClockKind
  len: number
  /** Сколько мс осталось тому, кого ждут. null: ждать можно сколько угодно. */
  left: number | null
}

/** Кто садится за доску. Для вошедшего сервер берёт имя из аккаунта. */
export interface Introduction {
  name?: string
  face?: string
}
export interface NewGame extends Introduction {
  n: number
  komi: number
  counting?: Counting
  handicap?: number
  color?: 'black' | 'white' | 'random' | Color | '?'
  clock?: ClockKind
}

/** k: сколько ходов видел игрок. Если на доске уже другое, сервер откажет. */
export type GameAction =
  | { type: 'move'; k: number; p: Point }
  | { type: 'pass' | 'undo' | 'resume'; k: number }
  | { type: 'dead'; k: number; p: Point }
  | { type: 'agree'; k: number; marks: number }
  | { type: 'undo-yes' | 'undo-no' | 'resign' | 'cancel' | 'again' }
  | { type: 'say'; t: string }

/** Отказ хода приносит свежую партию, чтобы экран сразу догнал сервер. */
export type GameErrorBody = ErrorBody & { game?: GameView }
