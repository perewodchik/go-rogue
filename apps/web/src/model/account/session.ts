// Вход, регистрация, выход, пароль, перенос прогресса гостя.
import { i18n } from '@tropa/i18n'
import type { Registration, StoredState, User } from '@tropa/protocol'
import { request } from '../../platform/index.ts'
import { chooseLang, hasChosenLang } from '../language.ts'
import { mergeSaved } from '../saved/merge.ts'
import { getSaved, replaceSaved } from '../saved/store.ts'
import type { Saved } from '../saved/types.ts'
import {
  adopt,
  asSaved,
  getUser,
  heroOf,
  readGuest,
  readMark,
  readUnsent,
  replaceQuietly,
  setUser,
  useAccount,
  writeGuest,
  writeMark,
  writeUnsent,
} from './identity.ts'
import { leave, mark, push, pushSoon, setRev, stopPushing } from './sync.ts'

/** Прогресс гостя переходит в новый аккаунт. */
export async function register(
  form: Pick<Registration, 'login' | 'password'> & { name: string },
): Promise<void> {
  const { lang } = i18n.now
  const state = getSaved()
  const answer = await request('POST /api/auth/register', {
    ...(lang !== 'xx' && { lang }),
    state: { ...state, hero: { ...state.hero, name: form.name } },
    face: state.hero.face,
    ...form,
  })
  setUser(answer.me)
  setRev(answer.rev)
  replaceQuietly({ ...getSaved(), hero: heroOf(answer.me) })
  mark(false)
}

export async function login(form: { login: string; password: string }): Promise<void> {
  enter(await request('POST /api/auth/login', form))
}
function enter({ me, rev, state, at }: { me: User } & StoredState): void {
  if (!getUser()) writeGuest(getSaved())
  setUser(me)
  setRev(rev)
  adopt(asSaved(state))
  const unsent = readUnsent(me.login)
  if (unsent) {
    writeUnsent(me.login, null)
    replaceQuietly(mergeSaved(getSaved(), unsent.state, unsent.at > at))
    mark(true)
    pushSoon(200)
  } else mark(false)
  if (me.lang && !hasChosenLang()) void chooseLang(me.lang)
}

export async function logout({ everywhere = false } = {}): Promise<void> {
  stopPushing()
  if (readMark()?.dirty) {
    await push()
    stopPushing()
  }
  await request('POST /api/auth/logout', { all: everywhere })
  leave()
}
export async function changePassword(old: string, fresh: string): Promise<void> {
  await request('POST /api/auth/password', { old, new: fresh })
}
export async function removeAccount(password: string): Promise<void> {
  await request('POST /api/auth/delete', { password })
  leave()
}

const LESSON = /^\d+\.\d+$/
export interface Leftover {
  lessons: number
  games: number
}
/** Что осталось от гостя, который играл здесь до входа. */
export function guestLeftover(state: Saved): Leftover | null {
  const guest = getUser() && !readMark()?.skip ? readGuest() : null
  if (!guest) return null
  const mine = new Set(state.games.map(({ id }) => id))
  const lessons = Object.keys(guest.done ?? {}).filter((id) => LESSON.test(id) && !state.done[id]).length
  const games = (guest.games ?? []).filter((game) => game.rec && !mine.has(game.id)).length
  return lessons + games ? { lessons, games } : null
}
export async function claimGuest(): Promise<void> {
  const guest = readGuest()
  if (!guest || !getUser()) return
  const state = getSaved()
  const { zero: _, ...rest } = guest
  const ours = { ...rest, games: (guest.games ?? []).filter((game) => game.rec) } as Saved
  if (state.zero) ours.zero = state.zero
  writeGuest(null)
  replaceSaved(mergeSaved(state, ours, false))
  await request('POST /api/auth/claim', {}).catch(() => {})
}
export function leaveGuest(): void {
  const known = readMark()
  if (known) writeMark({ ...known, skip: true }) // Следующая отправка ответ сотрёт: находка 39.
  // Ответ лежит в браузере, а не в хранилище: просим экраны посмотреть ещё раз.
  useAccount.setState({ user: getUser() && { ...getUser()! } })
}
