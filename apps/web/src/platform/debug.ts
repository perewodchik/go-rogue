// Панель разработчика. В npm run dev она есть всегда, в готовой сборке её включают адресом с ?debug,
// и браузер помнит об этом, пока не откроют ?debug=0.
import { readText, writeText } from './storage.ts'

const KEY = 'tropa.debug'

export function isDebug(): boolean {
  const asked = new URLSearchParams(location.search).get('debug')
  if (asked !== null) writeText(KEY, asked === '0' ? null : '1')
  return asked === '0' ? false : import.meta.env.DEV || readText(KEY) === '1'
}
