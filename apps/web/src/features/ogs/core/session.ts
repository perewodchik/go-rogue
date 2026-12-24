// Что помним об аккаунте OGS и что видно экранам: на связи ли мы и кто вошёл.
import { create } from 'zustand'
import { readJson, siteUrl, writeJson } from '../../../platform/index.ts'
import type { OgsBot, OgsUser } from './types.ts'

declare global {
  interface Window {
    /** Для выпуска: код приложения кладут в страницу до скриптов. */
    TropaKeys?: { ogsClient?: string; ogsHost?: string }
  }
}

const KEY = 'tropa.ogs'
interface Kept {
  token?: string
  /** Ключ, по которому выдают новый token. */
  fresh?: string
  /** До какого времени он действует. */
  till?: number
  user?: OgsUser
  /** Код приложения, который ввёл сам человек. */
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
  client: string
  /** Почему не вышло войти. */
  fault: string
  bots: Record<string, OgsBot>
}
const clientCode = () => window.TropaKeys?.ogsClient || kept.client || ''
export const useOgs = create<OgsState>()(() => ({
  status: 'off',
  isLogged: !!kept.token,
  user: kept.user ?? null,
  client: clientCode(),
  fault: '',
  bots: {},
}))

export const OGS = (window.TropaKeys?.ogsHost || 'https://online-go.com').replace(/\/$/, '')
/** Этот адрес указывают при регистрации приложения. */
export const returnAddress = siteUrl

export function setClient(client: string): void {
  save({ ...kept, client: client.trim() })
  useOgs.setState({ client: clientCode(), fault: '' })
}
export function keepToken(token: Required<Pick<Kept, 'token' | 'till'>> & Pick<Kept, 'fresh'>): void {
  save({ ...kept, ...token })
  useOgs.setState({ isLogged: true })
}
export function keepUser(user: OgsUser): void {
  save({ ...kept, user })
  useOgs.setState({ user })
}
/** Код приложения остаётся: вводить его второй раз незачем. */
export function logout(): void {
  save(kept.client ? { client: kept.client } : {})
  useOgs.setState({ isLogged: false, user: null })
}
