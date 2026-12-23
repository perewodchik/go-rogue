import type { Lang } from '@tropa/protocol'
import { Fault } from '../fault.ts'

/** Буквы одного алфавита: иначе «Аnna» с русской А выглядит как чужой логин. */
const LOGIN = /^(?:[a-z0-9_-]{3,20}|[а-яё0-9_-]{3,20}|[\p{Script=Han}0-9_-]{3,20})$/iu

export function goodLogin(value: unknown): string {
  const login = typeof value === 'string' ? value.normalize('NFKC').trim() : ''
  if (!LOGIN.test(login)) throw new Fault('login_form')
  return login
}
/** По этому ключу логины сравниваются: без регистра, «ё» как «е». */
export const loginKey = (login: string): string => login.toLowerCase().replaceAll('ё', 'е')

export const goodFace = (face: unknown): string =>
  typeof face === 'string' && /^hero-[a-z]$/.test(face) ? face : 'hero-a'
export const goodLang = (lang: unknown): Lang => (lang === 'en' || lang === 'zh' ? lang : 'ru')
