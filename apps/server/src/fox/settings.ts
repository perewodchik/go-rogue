import type { Address } from './Link.ts'

/** Входной сервер Fox. */
const FOX: Address = { host: '43.132.13.39', port: 10000 }

/** Сайт, где Fox показывает законченные партии. */
const FOX_SITE = 'https://h5.foxwq.com'

/** Проверкам с подставным Fox настоящий сайт не нужен: свой они называют в TROPA_FOX_WEB. */
export function readFoxSite(setting: string | undefined, own: string | undefined): string | null {
  if (own) return own.replace(/\/$/, '')
  return !setting || setting === 'on' ? FOX_SITE : null
}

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
