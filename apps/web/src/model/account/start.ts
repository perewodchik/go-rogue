// Запуск: спрашивает сервер, кто пришёл, и дальше следит за прогрессом, партиями и языком.
import { i18n } from '@tropa/i18n'
import type { ResponseOf } from '@tropa/protocol'
import { hasServer, request } from '../../platform/index.ts'
import { onGameAdded } from '../archive.ts'
import { dropDemo } from '../progress.ts'
import { getSaved, onLocalChange } from '../saved/store.ts'
import type { SavedGame } from '../saved/types.ts'
import {
  adopt,
  asSaved,
  blend,
  getUser,
  readMark,
  setUser,
  type SyncMark,
  useAccount,
  writeGuest,
  writeUnsent,
} from './identity.ts'
import { endSession, knownRev, leave, mark, noticeChange, pushSoon, setRev, whenEnded } from './sync.ts'

export interface AccountHooks {
  /** Человек за столом: прогресс под ним не меняем. */
  isAtTable(): boolean
  /** Прогресс сменился целиком: страницу надо открыть заново. */
  redraw(): void
}
type Visit = ResponseOf<'GET /api/me'>
let answered: Promise<boolean> = Promise.resolve(false)
/** Ответ сервера получен. false: сервера нет. */
export const accountReady = (): Promise<boolean> => answered

export function startAccount(hooks: AccountHooks): void {
  if (!hasServer()) return
  whenEnded(hooks.redraw)
  onLocalChange(noticeChange)
  onGameAdded(sendGame)
  i18n.subscribe(sendLang)
  document.addEventListener('visibilitychange', () => lookAgain(hooks))
  answered = request('GET /api/me').then(
    (visit) => {
      useAccount.setState({ server: 'on' })
      if (getSaved().demo && !visit.me) {
        dropDemo()
        hooks.redraw()
      }
      if (visit.me) resume(visit, hooks)
      else forget(hooks)
      return true
    },
    () => {
      useAccount.setState({ server: 'off' })
      return false
    },
  )
}

/** Вход ещё действует. */
function resume(visit: Visit, { redraw }: AccountHooks): void {
  const me = visit.me!
  const known = readMark()
  const isSame = known?.user === me.login
  if (!isSame && !known?.user) writeGuest(getSaved())
  setUser(me)
  setRev(visit.rev)
  const before = JSON.stringify(getSaved())
  if (isSame && known.dirty) sendUnsent(visit, known)
  else {
    if (!isSame || visit.rev !== known.rev) adopt(asSaved(visit.state))
    mark(false)
  }
  if (before !== JSON.stringify(getSaved())) redraw()
}
function sendUnsent(visit: Visit, known: SyncMark): void {
  if (visit.rev !== known.rev) blend(asSaved(visit.state), (visit.at ?? 0) > known.at, visit.me!, known.hero)
  mark(true)
  pushSoon(300)
}
/** Вход закончился, пока страница была закрыта. */
function forget({ redraw }: AccountHooks): void {
  const known = readMark()
  if (!known?.user) return
  if (known.dirty) writeUnsent(known.user, { state: getSaved(), at: known.at })
  leave()
  redraw()
}

/**
 * Партия сразу уходит в историю. Не ушла: попадёт туда вместе с прогрессом.
 * Партии по ссылке пишет сам сервер.
 */
function sendGame(game: SavedGame): void {
  const { kind } = game
  if (!getUser() || !game.rec || (kind !== 'bot' && kind !== 'ogs' && kind !== 'sgf')) return
  request('POST /api/history', { ...game, kind }).catch(() => {})
}
function sendLang(): void {
  const { lang } = i18n.now
  if (!getUser() || lang === 'xx' || getUser()!.lang === lang) return
  request('PATCH /api/me', { lang })
    .then(({ me }) => getUser() && setUser(me))
    .catch(() => {})
}

const MINUTE = 60_000
let looked = Date.now()
/** Вернулись на вкладку: пока её не было видно, заниматься могли на другом устройстве. */
function lookAgain({ isAtTable }: AccountHooks): void {
  if (document.hidden || !getUser() || Date.now() - looked < MINUTE || isAtTable()) return
  looked = Date.now()
  if (readMark()?.dirty) return pushSoon(0)
  request('GET /api/me')
    .then((visit) => {
      if (!visit.me) return endSession()
      if (visit.rev === knownRev() || readMark()?.dirty) return
      setUser(visit.me)
      setRev(visit.rev)
      adopt(asSaved(visit.state))
      mark(false)
    })
    .catch(() => {})
}
