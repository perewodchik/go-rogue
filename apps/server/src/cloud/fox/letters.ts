import type { ErrorCode, FoxAction } from '@tropa/protocol'
import type { LoginSource } from '../../fox/desk.ts'
import type { Login } from '../../fox/enter.ts'
import { close, open } from '../../fox/FoxLogins.ts'
import type { FoxCarry } from '../../fox/Past.ts'
import type { Untrusted } from '../../http/messages.ts'

/** Что человек просит у сеанса. */
export type Wish =
  | { type: 'enter'; login: Login; source: LoginSource }
  | { type: 'leave' }
  | { type: 'forget' }
  | { type: 'do'; action: Untrusted<FoxAction> }
/** reply: куда ответить. till: дальше ответа уже не ждут, и просьбу выполнять нельзя. */
export type Letter = Wish & { reply: string; till: number }
export type Reply = { error: ErrorCode; status: number } | { error: null }
export type Box = FoxCarry & { source: LoginSource }

export const seal = (key: string, content: object): string => close(key, content).toString('base64')
export const unseal = <T>(key: string, text: string): T => open<T>(key, Buffer.from(text, 'base64'))
export const sleep = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms))
