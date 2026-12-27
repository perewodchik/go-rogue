// Все запросы приложения. Браузер и сервер берут типы отсюда, поэтому разойтись не могут.
import type { Color } from '@tropa/go'
import type { AdviceAnswer, AdviceRequest } from './advice.ts'
import type { FeedbackItem, NewFeedback, Remark, RemarkMore } from './feedback.ts'
import type { FoxAction, FoxLogin, FoxPast } from './fox.ts'
import type { GameAction, GameBrief, GameView, Introduction, NewGame } from './game.ts'
import type { HistoryItem, HistoryKind, HistoryNote, OpenRecord } from './history.ts'
import type { NewSteps, Visit, VisitSteps } from './journey.ts'
import type { OgsAccount, OgsAnswer, OgsAsk, OgsLogin } from './ogs.ts'
import type { Guest, Registration, StoredState, User } from './people.ts'
import type { SavedState } from './state.ts'

interface Route<Request, Response> {
  req: Request
  res: Response
}
type Nothing = Record<string, never>
interface GameAnswer {
  game: GameView
  you: Color | null
}

export interface ServerInfo {
  app: 'tropa'
  v: number
  lan: boolean
  port: number
  /** Адреса в домашней сети. */
  urls: string[]
}
export interface HistoryPage {
  items: HistoryItem[]
  more: boolean
  kinds: Partial<Record<HistoryKind, number>>
}
export interface Export {
  account: User | null
  progress: SavedState | null
  games: object[]
  notes: FeedbackItem[]
}

export interface Api {
  'GET /api/me': Route<
    null,
    { me: User | null; guest: Guest | null; state: SavedState | null; rev: number; at?: number }
  >
  'GET /api/info': Route<null, ServerInfo>

  'POST /api/auth/register': Route<Registration, { me: User; rev: number }>
  'POST /api/auth/login': Route<{ login: string; password: string }, { me: User } & StoredState>
  'POST /api/auth/logout': Route<{ all?: boolean }, Nothing>
  'POST /api/auth/password': Route<{ old: string; new: string }, Nothing>
  'POST /api/auth/delete': Route<{ password: string }, Nothing>
  /** Забрать партии, сыгранные здесь гостем. */
  'POST /api/auth/claim': Route<Nothing, Nothing>
  /** Стать хозяином сайта по одноразовому ключу. */
  'POST /api/auth/admin': Route<{ key: string }, { me: User }>

  'PATCH /api/me': Route<Partial<Pick<User, 'name' | 'face' | 'lang'>>, { me: User }>
  /** При ошибке conflict тело ошибки это StoredState с сервера. */
  'PUT /api/state': Route<{ state: SavedState; rev: number }, { rev: number }>
  'GET /api/export': Route<null, Export>

  'GET /api/games': Route<null, { items: GameBrief[] }>
  'POST /api/games': Route<NewGame, GameAnswer>
  /** Партия по ссылке или запись из чьей-то истории. */
  'GET /api/games/:id': Route<null, GameAnswer | { game: null; you: null; record: OpenRecord }>
  'POST /api/games/:id/join': Route<Introduction, GameAnswer>
  'POST /api/games/:id/do': Route<GameAction, { game: GameView }>
  /** Поток: каждое событие это GameView целиком, поэтому после обрыва догонять нечего. */
  'GET /api/games/:id/events': Route<null, never>

  /** В адресе бывают kind и before. */
  'GET /api/history': Route<null, HistoryPage>
  'POST /api/history': Route<HistoryNote, { id: string }>

  'GET /api/feedback': Route<null, { items: FeedbackItem[] }>
  'POST /api/feedback': Route<NewFeedback, { no: number }>
  /** Все замечания, новые сверху: хозяину сайта и его скрипту с ключом. */
  'GET /api/remarks': Route<null, { items: Remark[] }>
  /** no: номер замечания в адресе. */
  'GET /api/remarks/more': Route<null, RemarkMore>
  /** reply: ответ автору. null возвращает замечание в открытые. */
  'POST /api/remarks/mark': Route<{ no: number; reply: string | null }, Nothing>
  /** Исправить слова замечания. Только хозяин в своём аккаунте, ключом нельзя. */
  'POST /api/remarks/edit': Route<{ no: number; text: string }, Nothing>
  /** Новый ключ для скрипта. Прежний сразу перестаёт работать. */
  'POST /api/remarks/key': Route<Nothing, { key: string }>

  /** Что человек делает в приложении. Читает это только хозяин сайта. */
  'POST /api/journey': Route<NewSteps, Nothing>
  'GET /api/journey/visits': Route<null, { visits: Visit[] }>
  /** visits: номера заходов через запятую. */
  'GET /api/journey/steps': Route<null, { visits: VisitSteps[] }>
  /** Стереть заходы вместе с событиями. Вернуть их нельзя. */
  'POST /api/journey/remove': Route<{ visits: string[] }, Nothing>

  /** Поток: каждое событие это FoxView целиком. */
  'GET /api/fox/events': Route<null, never>
  /** Пароль уходит только на Fox. */
  'POST /api/fox/login': Route<FoxLogin, Nothing>
  /** Забыть запомненный вход. */
  'POST /api/fox/forget': Route<Nothing, Nothing>
  'POST /api/fox/logout': Route<Nothing, Nothing>
  'POST /api/fox/do': Route<FoxAction, Nothing>
  /**
   * Законченные партии любого игрока: ?name=ник или uid=номер аккаунта, after=номер партии.
   * Входить для этого не надо.
   */
  'GET /api/fox/games': Route<null, FoxPast>
  /** Запись одной партии: ?id=номер. */
  'GET /api/fox/record': Route<null, { sgf: string }>

  /** Пароль уходит только на OGS, у нас не хранится. */
  'POST /api/ogs/login': Route<OgsLogin, { user: OgsAccount }>
  'POST /api/ogs/logout': Route<Nothing, Nothing>
  'POST /api/ogs/ask': Route<OgsAsk, OgsAnswer>

  /** Подсказка сильной программы. */
  'POST /api/advice': Route<AdviceRequest, AdviceAnswer>
}
export type Endpoint = keyof Api
export type RequestOf<E extends Endpoint> = Api[E]['req']
export type ResponseOf<E extends Endpoint> = Api[E]['res']

/** Метка в странице, которую ставит сервер: по ней приложение узнаёт, что за ним свой сервер. */
export const SERVER_MARK = 'tropa-server'
/** Содержимое метки у сервера, который отдаёт страницу по адресам приложения. У прежнего там было «1». */
export const PATHS_MARK = '2'
/** Первое слово этих адресов. Что по ним показать, решает приложение. */
export const PAGES: readonly string[] = ['trail', 'book', 'drills', 'play', 'me', 'dev', 'g']
