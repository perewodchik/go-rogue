import type { ServerResponse } from 'node:http'
import type { FoxAction, FoxView } from '@tropa/protocol'
import type { Untrusted } from '../http/messages.ts'
import type { Login } from './enter.ts'

/**
 * Что могут запросы. Дома за этим сеансы в памяти (Foxes), в облаке ещё и почта между копиями (CloudFoxes).
 * key: метка браузера из cookie.
 */
export interface FoxDesk {
  watch(key: string, res: ServerResponse): void
  /** isKept: запомнить вход, если пароль подойдёт. */
  enter(key: string, login: Login, isKept: boolean): void | Promise<void>
  enterSaved(key: string): void | Promise<void>
  forget(key: string): void | Promise<void>
  leave(key: string): void | Promise<void>
  act(key: string, action: Untrusted<FoxAction>): void | Promise<void>
  stop(): void
}

/** typed: пароль набрали. keep: и просили запомнить, когда подойдёт. saved: взяли запомненный. */
export type LoginSource = 'typed' | 'keep' | 'saved'

export const EMPTY_VIEW: Omit<FoxView, 'now' | 'status' | 'saved'> = {
  step: null,
  flaw: null,
  user: null,
  halls: [],
  search: null,
  missed: null,
  game: null,
}
