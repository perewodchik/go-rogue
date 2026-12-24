import type { Address } from './Link.ts'

/** Входной сервер Fox. */
const FOX: Address = { host: '43.132.13.39', port: 10000 }

/**
 * TROPA_FOX: on, off или свой адрес для проверок.
 * За прокси сервер виден всему интернету. Чужие пароли через него сами не пойдут: Fox включают явно.
 */
export function readFoxAddress(setting: string | undefined, isPublic: boolean): Address | null {
  if (setting === 'off') return null
  const own = /^([\w.-]+):(\d{1,5})$/.exec(setting ?? '')
  if (own) return { host: own[1]!, port: Number(own[2]) }
  return setting === 'on' || !isPublic ? FOX : null
}
