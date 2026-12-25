// Где лежат замечания: в папке у обычного сервера, в общей базе в облаке.
import type { FeedbackItem, NewFeedback, Remark, RemarkMore } from '@tropa/protocol'
import type { PlayerKey } from '../accounts/player.ts'
import { cleanLine, cleanText } from '../clean.ts'
import { need } from '../fault.ts'
import type { Untrusted } from '../http/messages.ts'
import type { Author } from './note.ts'
import { type Picture, readPicture } from './picture.ts'

type Soon<T> = T | Promise<T>

export interface Remarks {
  /** Возвращает номер замечания. */
  add(remark: Untrusted<NewFeedback>, by: Author): Soon<number>
  /** Свои замечания, новые сверху. */
  mine(keys: PlayerKey[]): Soon<FeedbackItem[]>
  /** Все, новые сверху. */
  list(): Soon<Remark[]>
  /** null: такого номера нет. */
  more(no: number): Soon<RemarkMore | null>
  /** reply: что ответить автору. null возвращает замечание в открытые. Нет такого номера: false или null. */
  mark(no: number, reply: string | null): Soon<unknown>
  /** Меняет слова. Нет такого номера: false или null. */
  edit(no: number, text: string): Soon<unknown>
  /** Замечания переходят к другому автору: гость завёл аккаунт или аккаунт удалили. */
  reassign(from: PlayerKey, by: Author): Soon<void>
}

const MAX_CONTEXT = 100e3
/** Автор всегда видит, что замечание разобрали. */
export const PLAIN_REPLY = 'Сделано'

export const nameOf = ({ login, name }: Author): string => login ?? (name || 'гость')

export function readWords(text: unknown): string {
  const words = cleanText(text, 4000)
  need(words.length >= 2, 'empty')
  return words
}

/** Присланное снаружи проверяем и подрезаем. */
export function readRemark({ text, shot, page, ctx }: Untrusted<NewFeedback>) {
  const words = readWords(text)
  const picture: Picture | null = shot ? readPicture(typeof shot === 'string' ? shot : '') : null
  return { text: words, page: cleanLine(page, 200), ctx: readContext(ctx), picture }
}

/** Что было на экране. Слишком длинное обрезаем, но не теряем. */
function readContext(context: unknown): unknown {
  if (!context || typeof context !== 'object') return null
  const text = JSON.stringify(context)
  return text.length < MAX_CONTEXT ? context : { cut: text.slice(0, MAX_CONTEXT) }
}
