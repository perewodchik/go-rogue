// Прогресс вошедшего уходит на сервер через полторы секунды после изменения.
// Если на другом устройстве он новее, сервер присылает ту версию: сливаем и отправляем ещё раз.
import type { StoredState } from '@tropa/protocol'
import { request, ServerError } from '../../platform/index.ts'
import { getSaved } from '../saved/store.ts'
import {
  adopt,
  asSaved,
  blend,
  getUser,
  heroOf,
  readGuest,
  readMark,
  replaceQuietly,
  setUser,
  writeGuest,
  writeMark,
  writeUnsent,
} from './identity.ts'

const PAUSE = 1500
const SOON = 60
const AFTER_FAILURE = 20_000

/** Номер версии на сервере, от которой мы отталкиваемся. */
let rev = 0
/** Растёт с каждым изменением: видно, менялось ли что-то, пока шла отправка. */
let version = 0
let timer: ReturnType<typeof setTimeout> | undefined
let isBusy = false
let isAskedAgain = false
let onEnded: () => void = () => {}

export const knownRev = (): number => rev
export function setRev(next: number): void {
  rev = next
}
export function whenEnded(run: () => void): void {
  onEnded = run
}

export function mark(dirty: boolean): void {
  const user = getUser()
  const known = readMark()
  writeMark(
    user && {
      ...(known?.skip && known.user === user.login && { skip: true }),
      user: user.login,
      rev,
      dirty,
      hero: heroOf(user),
      at: dirty ? Date.now() : (known?.at ?? Date.now()),
    },
  )
}
export function pushSoon(ms = PAUSE): void {
  clearTimeout(timer)
  timer = setTimeout(() => void push(), ms)
}
export const stopPushing = (): void => clearTimeout(timer)

/** Прогресс изменил человек. */
export function noticeChange(): void {
  if (!getUser()) return
  version++
  mark(true)
  pushSoon()
}

export async function push(): Promise<void> {
  if (!getUser()) return
  if (isBusy) {
    isAskedAgain = true
    return
  }
  isBusy = true
  let next = await send()
  isBusy = false
  if (isAskedAgain) {
    isAskedAgain = false
    next ||= SOON
  }
  if (next) pushSoon(next)
}

/** Возвращает, через сколько повторить. 0: всё отправлено. */
async function send(): Promise<number> {
  const sent = version
  try {
    await sendHero()
    const answer = await request('PUT /api/state', { state: getSaved(), rev })
    rev = answer.rev
    if (getUser()) mark(sent !== version)
    return sent === version ? 0 : PAUSE
  } catch (error) {
    const code = error instanceof ServerError ? error.code : ''
    if (code === 'conflict' && getUser()) return acceptTheirs((error as ServerError).body)
    if (code !== 'auth') return AFTER_FAILURE
    endSession()
    return 0
  }
}

async function sendHero(): Promise<void> {
  const user = getUser()!
  const { hero } = getSaved()
  if (hero.name === user.name && hero.face === user.face) return
  const { me } = await request('PATCH /api/me', { name: hero.name, face: hero.face })
  if (getUser() !== user) return
  setUser(me)
  replaceQuietly({ ...getSaved(), hero: heroOf(me) })
}

function acceptTheirs(body: object): number {
  const theirs = body as StoredState
  const user = getUser()!
  const state = asSaved(theirs.state)
  const now = { ...user, ...(state?.hero && heroOf(state.hero)) }
  blend(state, theirs.at > (readMark()?.at ?? 0), now, user)
  setUser(now)
  rev = theirs.rev
  mark(true)
  return SOON
}

/** Человек вышел: возвращается гость этого браузера. */
export function leave(): void {
  stopPushing()
  setUser(null)
  rev = 0
  writeMark(null)
  const guest = readGuest()
  writeGuest(null)
  adopt(guest)
}
/** Вход закончился на другом устройстве: неотправленное дождётся следующего входа. */
export function endSession(): void {
  const user = getUser()
  const known = readMark()
  if (user && known?.dirty) writeUnsent(user.login, { state: getSaved(), at: known.at })
  leave()
  onEnded()
}
