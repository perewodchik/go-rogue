// Что помним об аккаунте OGS и что видно экранам: на связи ли мы и кто вошёл.
import { create } from 'zustand'
import { readJson, request, writeJson } from '../../../platform/index.ts'
import type { OgsBot, OgsUser } from './types.ts'

declare global {
  interface Window {
    TropaKeys?: { ogsHost?: string }
  }
}

const KEY = 'tropa.ogs'
interface Kept {
  /** Вошли логином и паролем: сам вход лежит в cookie, страница его не видит. */
  isSite?: boolean
  /** Прежний вход, через приложение OGS. Кто так вошёл, у того он работает и дальше. */
  token?: string
  /** Ключ, по которому выдают новый token. */
  fresh?: string
  /** До какого времени он действует. */
  till?: number
  user?: OgsUser
  /** Код приложения для прежнего входа. */
  client?: string
}
let kept: Kept = readJson<Kept>(KEY) ?? {}
export const getKept = (): Readonly<Kept> => kept
function save(next: Kept): void {
  kept = next
  writeJson(KEY, kept)
}

/** lost: не удаётся подключиться уже несколько раз. */
export type LinkStatus = 'off' | 'wait' | 'on' | 'lost'
interface OgsState {
  status: LinkStatus
  isLogged: boolean
  user: OgsUser | null
  /** Почему OGS не узнал аккаунт. */
  fault: string
  bots: Record<string, OgsBot>
}
const isKept = () => !!(kept.token || kept.isSite)
export const useOgs = create<OgsState>()(() => ({
  status: 'off',
  isLogged: isKept(),
  user: kept.user ?? null,
  fault: '',
  bots: {},
}))

export const OGS = (window.TropaKeys?.ogsHost || 'https://online-go.com').replace(/\/$/, '')

/** Вошли паролем. */
export function keepSite(user: OgsUser): void {
  save({ isSite: true, user })
  useOgs.setState({ isLogged: true, user, fault: '' })
}
export function keepToken(token: Required<Pick<Kept, 'token' | 'till'>> & Pick<Kept, 'fresh'>): void {
  save({ ...kept, ...token })
  useOgs.setState({ isLogged: true })
}
export function keepUser(user: OgsUser): void {
  save({ ...kept, user })
  useOgs.setState({ user })
}
export function logout(): void {
  // Сервер закроет вход и на самом OGS.
  if (kept.isSite) request('POST /api/ogs/logout').catch(() => {})
  save({})
  useOgs.setState({ isLogged: false, user: null })
}
