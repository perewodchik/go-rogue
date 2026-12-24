// Кто сейчас за экраном и что об этом помнит браузер. Меняют это sync.ts и session.ts.
import type { User } from '@tropa/protocol'
import { create } from 'zustand'
import { hasServer, readJson, writeJson } from '../../platform/index.ts'
import { mergeSaved } from '../saved/merge.ts'
import { getSaved, replaceSaved } from '../saved/store.ts'
import type { Hero, Saved } from '../saved/types.ts'
import { blank, complete } from '../saved/v1.ts'

export interface Account {
  user: User | null
  /** asking: сервер ещё не ответил. off: сервера нет, и ни одного лишнего запроса. */
  server: 'asking' | 'on' | 'off'
}
export const useAccount = create<Account>()(() => ({ user: null, server: hasServer() ? 'asking' : 'off' }))
export const getUser = (): User | null => useAccount.getState().user
export const setUser = (user: User | null): void => useAccount.setState({ user })
export const isOnline = (): boolean => useAccount.getState().server === 'on'

/** Что браузер знает о прогрессе на сервере. */
export interface SyncMark {
  user: string
  rev: number
  /** Есть неотправленное. */
  dirty: boolean
  /** Имя и портрет, которые были у аккаунта в прошлый раз. */
  hero: { name: string; face: string }
  at: number
  /** Прогресс гостя переносить не нужно. */
  skip?: boolean
}
/** Прогресс, который не успел уйти на сервер до выхода. */
export interface Unsent {
  state: Saved
  at: number
}

const SYNC = 'tropa.sync'
const GUEST = 'tropa.guest'
const unsentKey = (login: string) => `tropa.left.${login}`
export const readMark = (): SyncMark | null => readJson(SYNC)
export const writeMark = (mark: SyncMark | null): void => writeJson(SYNC, mark)
/** Гость, который был здесь до входа, ждёт отдельно и возвращается после выхода. */
export const readGuest = (): Saved | null => readJson(GUEST)
export const writeGuest = (state: Saved | null): void => writeJson(GUEST, state)
export const readUnsent = (login: string): Unsent | null => readJson(unsentKey(login))
export const writeUnsent = (login: string, unsent: Unsent | null): void => writeJson(unsentKey(login), unsent)

export const asSaved = (state: unknown): Saved | null => state as Saved | null
export const replaceQuietly = (state: Saved): void => replaceSaved(state, { fromServer: true })
export const heroOf = (user: { name: string; face: string }): Hero => ({
  name: user.name,
  face: user.face as Hero['face'],
})

/** Прогресс аккаунта или гостя встаёт на место прежнего. */
export function adopt(state: Saved | null): void {
  const { set } = getSaved()
  const user = getUser()
  const next = complete({ ...blank(), ...state, set: { ...set, ...state?.set } })
  replaceQuietly(user ? { ...next, hero: heroOf(user) } : next)
}

/**
 * Вливает версию с сервера. Имя и портрет у аккаунта одни на все устройства: своё главнее,
 * только если его меняли здесь. known: что было на сервере в прошлый раз.
 */
export function blend(
  theirs: Saved | null,
  theirsNewer: boolean,
  user: { name: string; face: string },
  known: { name: string; face: string } | undefined,
): void {
  const { hero } = getSaved()
  const isOwn = !!known && (hero.name !== known.name || hero.face !== known.face)
  const merged = mergeSaved(getSaved(), theirs, theirsNewer)
  const sameStart = (merged.zero || 0) === (theirs?.zero || 0)
  replaceQuietly({ ...merged, hero: isOwn ? hero : sameStart ? heroOf(user) : merged.hero })
}
