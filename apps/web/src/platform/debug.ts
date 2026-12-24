// Панель разработчика открывается по F1 в npm run dev и на своём компьютере. На чужом адресе её нет,
// пока не откроют страницу с ?debug: браузер запомнит это до ?debug=0.
import { isLocalSite } from './site.ts'
import { readText, writeText } from './storage.ts'

const KEY = 'tropa.debug'

export function isDebug(): boolean {
  const asked = new URLSearchParams(location.search).get('debug')
  if (asked !== null) writeText(KEY, asked === '0' ? null : '1')
  return asked === '0' ? false : import.meta.env.DEV || isLocalSite() || readText(KEY) === '1'
}
