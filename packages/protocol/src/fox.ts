// Fox: партию ведёт их сервер. Наш держит с ним связь и пересказывает браузеру, что происходит.
import type { Color, Point } from '@tropa/go'
import type { Stones, WireMove } from './game.ts'

/** closed: на этом сервере Fox выключен. enter: входим. lost: связь пропала, подключаемся снова. */
export type FoxStatus = 'closed' | 'off' | 'enter' | 'on' | 'lost'
/** Чем занят вход: пароль, выбор игрового сервера, список залов. */
export type FoxStep = 'login' | 'server' | 'halls'
/** Почему не вошли или вышли. refused: Fox отказал. silent: не отвечает. kicked: вошли в другом месте. */
export type FoxFlaw = 'password' | 'refused' | 'silent' | 'kicked'

/** Зал: доска и время, на которых ищут соперника. Время в секундах. */
export interface FoxHall {
  id: number
  n: number
  main: number
  periods: number
  byo: number
  /** Сколько людей в зале. null: Fox не сказал. */
  people: number | null
}
export interface FoxSearch {
  hall: number
  since: number
  /** Когда Fox бросит искать. */
  till: number | null
}

export interface FoxPlayer {
  name: string
  /** Сила в счёте Fox: 0 это 18 кю, 18 это 1 дан. */
  grade: number | null
  bot: boolean
  /** Номер аккаунта. Знаем только свой, после входа. */
  uid?: number
}
/** Сколько осталось игроку, в секундах. */
export interface FoxTime {
  main: number
  periods: number
  /** Остаток текущего периода. */
  byo: number
}
export interface FoxClock {
  B: FoxTime
  W: FoxTime
  /** Длина периода. */
  per: number
  /** Чьё время идёт и с какого момента. */
  run: Color | null
  since: number
  /** Часы стоят с этого момента: считают очки, пауза, соперник пропал. */
  stop: number | null
}

/**
 * asked: мы предложили посчитать. request: предлагает соперник. wait: считает Fox.
 * offer: Fox посчитал и ждёт нашего ответа. agreed: мы согласны, ждём соперника.
 */
export type FoxCountStage = 'asked' | 'request' | 'wait' | 'offer' | 'agreed'
export interface FoxCount {
  stage: FoxCountStage
  winner: Color | null
  /** Камни и земля вместе, коми не вычтено. */
  points: Record<Color, number> | null
  /** Чьё место. Fox присылает карту только для доски 19×19. */
  land: Record<Color, Point[]> | null
}
/** away: соперник пропал и не вернулся. void: партия слишком короткая, не засчитана. */
export interface FoxResult {
  winner: Color | null
  by: 'score' | 'resign' | 'time' | 'away' | 'void' | 'other'
  diff: number | null
}
/** О чём можно попросить соперника. */
export type FoxPlea = 'undo' | 'draw'
export interface FoxGame {
  id: string
  n: number
  komi: number
  handicap: number
  setup: Stones
  moves: WireMove[]
  turn: Color
  me: Color
  players: Record<Color, FoxPlayer>
  clock: FoxClock
  phase: 'play' | 'end'
  /** Что мы отправили и на что Fox ещё не ответил. */
  busy: 'move' | 'pass' | 'count' | 'answer' | 'resign' | 'ask' | 'reply' | null
  count: FoxCount | null
  /** Соперник просит вернуть ход или ничью и ждёт ответа. */
  plea: FoxPlea | null
  /** О том же просим мы, и соперник ещё не ответил. */
  ask: FoxPlea | null
  /** Соперник пропал: до какого времени Fox его ждёт. */
  away: number | null
  paused: boolean
  /** С какого хода партия засчитывается. */
  valid: number
  result: FoxResult | null
  started: number
  ended: number
}

/** Законченная партия с сайта Fox. */
export interface FoxPastGame {
  id: string
  n: number
  komi: number
  handicap: number
  players: Record<Color, FoxPlayer>
  /** Сколько в ней ходов. */
  count: number
  result: FoxResult
  at: number
}
/** Партии игрока, новые сверху. */
export interface FoxPast {
  /** Номер аккаунта: по нему спрашивают продолжение. */
  uid: number
  /** Как Fox пишет этот ник. */
  name: string
  games: FoxPastGame[]
  /** С какого номера продолжать. null: дальше ничего нет. */
  more: string | null
}

/** Всё, что известно о Fox. Каждое событие потока это FoxView целиком. */
export interface FoxView {
  /** Время сервера в момент ответа: часы на экране считают от него. */
  now: number
  status: FoxStatus
  step: FoxStep | null
  flaw: FoxFlaw | null
  user: FoxPlayer | null
  /** Под каким именем в этом браузере запомнен вход. */
  saved: string | null
  halls: FoxHall[]
  search: FoxSearch | null
  /** Чем кончился прошлый поиск, если партии не вышло. */
  missed: 'nobody' | 'refused' | null
  game: FoxGame | null
}

/** keep: запомнить вход, если пароль подойдёт. saved: войти запомненным. */
export type FoxLogin = { name: string; password: string; keep?: boolean } | { saved: true }

/** k: сколько ходов видел игрок. */
export type FoxAction =
  | { type: 'find'; hall: number }
  | { type: 'stop' }
  | { type: 'move'; k: number; p: Point }
  | { type: 'pass' | 'count' | FoxPlea; k: number }
  /** answer: о подсчёте. reply: на просьбу соперника. */
  | { type: 'answer' | 'reply'; yes: boolean }
  | { type: 'resign' }
