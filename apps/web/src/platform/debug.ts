// Инструменты разработчика: вкладка «Разработка» и панель по F1. Они есть в npm run dev,
// на своём компьютере и у хозяина сайта. На чужом адресе их нет, пока не откроют страницу
// с ?debug: браузер запомнит это до ?debug=0.
// Прячет их только приложение: всё, что другим знать нельзя, закрывает сервер.
import { useSyncExternalStore } from 'react'
import { isLocalSite } from './site.ts'
import { readText, writeText } from './storage.ts'

const KEY = 'tropa.debug'
/** Помним между запусками: страница открывается раньше, чем сервер скажет, кто пришёл. */
const ADMIN = 'tropa.admin'
const listeners = new Set<() => void>()

export function isDebug(): boolean {
  const asked = new URLSearchParams(location.search).get('debug')
  if (asked !== null) writeText(KEY, asked === '0' ? null : '1')
  if (asked === '0') return false
  return import.meta.env.DEV || isLocalSite() || readText(KEY) === '1' || readText(ADMIN) === '1'
}

/** Сервер сказал, хозяин ли это. */
export function setAdmin(is: boolean): void {
  if (is === (readText(ADMIN) === '1')) return
  writeText(ADMIN, is ? '1' : null)
  for (const tell of listeners) tell()
}
const listen = (tell: () => void) => {
  listeners.add(tell)
  return () => listeners.delete(tell)
}
export const useDebug = (): boolean => useSyncExternalStore(listen, isDebug)
