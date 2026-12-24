// Где лежит сайт и что умеет сервер за ним.
import { PATHS_MARK, SERVER_MARK } from '@tropa/protocol'

/** Метку в страницу ставит сам сервер. */
const serverMark = (): string | undefined =>
  typeof document === 'undefined' || !/^https?:$/.test(location.protocol)
    ? undefined
    : document.querySelector<HTMLMetaElement>(`meta[name="${SERVER_MARK}"]`)?.content

export const hasServer = (): boolean => serverMark() !== undefined
/** Сервер отдаёт страницу по любому адресу приложения. Файлу и простому хостингу остаются адреса с «#». */
export const hasPaths = (): boolean => serverMark() === PATHS_MARK

const findRoot = (): string => {
  // Описание приложения лежит в корне, и ссылка на него верна на любой странице.
  const manifest = typeof document === 'undefined' ? null : document.querySelector('link[rel=manifest]')
  return new URL('.', (manifest as HTMLLinkElement | null)?.href ?? location.href).href
}
let root: string | undefined
/** Корень сайта: от него считаются запросы, картинки и адреса. */
export const siteUrl = (): string => (root ??= findRoot())

/** Адрес страницы будет меняться, а относительные ссылки браузер считает от него: делаем их полными. */
export function pinSite(): void {
  siteUrl()
  for (const link of document.querySelectorAll<HTMLLinkElement>('link[rel=manifest], link[rel*=icon]'))
    link.setAttribute('href', link.href)
}

/** Страница открыта на этом же компьютере: ссылка на неё у других не откроется. */
export const isLocalSite = (): boolean =>
  /^(localhost|127\.0\.0\.1|\[::1\]|.*\.localhost)$/.test(location.hostname)

/** Страницу открыли по адресу домашней сети. */
export const isHomeNetwork = (): boolean => /^(10|192\.168|172\.(1[6-9]|2\d|3[01]))\./.test(location.hostname)
