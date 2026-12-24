// Строка браузера. За страницей свой сервер: адрес обычный, /trail/temple.
// Сервера нет: такую страницу никто не отдаст, поэтому раздел стоит после «#».
import { hasPaths, siteUrl } from '../platform/index.ts'

const trim = (path: string) => path.replace(/\/+$/, '')
export const isSame = (one: string, other: string): boolean => trim(one) === trim(other)

/** Раздел из строки браузера. */
export function readAddress(): string {
  const hash = location.hash.slice(1)
  // Ссылки с «#» раздавали раньше: они важнее пути.
  if (hash || !hasPaths()) return hash
  const path = location.pathname.slice(new URL(siteUrl()).pathname.length)
  return trim(path === 'index.html' ? '' : path)
}

/** Для ссылок внутри приложения. */
export const hrefOf = (path: string): string => (hasPaths() ? siteUrl() : '#') + path
/** Адрес целиком: его отправляют другу. */
export const fullAddress = (path: string): string => new URL(hrefOf(path), siteUrl()).href

export function writeAddress(path: string, replace: boolean): void {
  const isOldLink = hasPaths() && !!location.hash
  if (isSame(readAddress(), path) && !isOldLink) return
  // Вопрос в адресе (?lang=en) переживает переходы, как и раньше.
  const next = hasPaths() ? hrefOf(path) + location.search : hrefOf(path)
  try {
    history[replace ? 'replaceState' : 'pushState'](null, '', next)
  } catch {
    // В чужой рамке адрес менять нельзя.
  }
}
