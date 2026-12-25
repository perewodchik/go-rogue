// Откуда пришёл запрос: как страница называет этот сайт и с какого адреса она.
import type { IncomingMessage } from 'node:http'
import { hostname, networkInterfaces } from 'node:os'
import type { Settings } from '../settings.ts'

type Access = Pick<Settings, 'lan' | 'proxy'>

const LOCAL_NAME = /^(localhost|127\.0\.0\.1|\[::1\]|[\w-]+\.localhost)$/i
const NETWORK_ADDRESS = /^\d+\.\d+\.\d+\.\d+$/

const lastOf = (header: string | string[] | undefined) =>
  String(header ?? '')
    .split(',')
    .at(-1)!
    .trim()

export interface Origin {
  secure: boolean
  /** Адрес сайта, каким его видит браузер. */
  url: string
}

/**
 * Без прокси отвечаем только своим именам, иначе null:
 * чужой сайт мог бы направить своё имя на этот компьютер.
 */
export function originOf(req: IncomingMessage, { lan, proxy }: Access): Origin | null {
  const secure = proxy ? lastOf(req.headers['x-forwarded-proto']) === 'https' : 'encrypted' in req.socket
  const forwarded = proxy ? req.headers['x-forwarded-host'] : undefined
  const host = String(forwarded || req.headers.host || '').toLowerCase()
  if (!proxy && !isOwnName(host.replace(/:\d+$/, ''), lan)) return null
  return { secure, url: `${secure ? 'https' : 'http'}://${host}` }
}

function isOwnName(name: string, lan: boolean): boolean {
  if (LOCAL_NAME.test(name)) return true
  const computer = hostname().toLowerCase()
  return lan && (NETWORK_ADDRESS.test(name) || name === computer || name === `${computer}.local`)
}

const LOCAL_SITE = /^(localhost|127\.0\.0\.1|\[::1\]|.+\.localhost)$/
/** Пароль от чужого сайта можно принять: по открытой сети его прочтёт любой сосед. */
export const isPrivate = ({ secure, site }: { secure: boolean; site: string }): boolean =>
  secure || LOCAL_SITE.test(new URL(site).hostname)

/** Адрес для ограничения частоты. У IPv6 берём сеть: внутри неё человек меняет адреса как хочет. */
export function addressOf(req: IncomingMessage, { proxy }: Pick<Access, 'proxy'>): string {
  const direct = req.socket.remoteAddress ?? ''
  const address = ((proxy && lastOf(req.headers['x-forwarded-for'])) || direct).replace(/^::ffff:/, '')
  return address.includes(':') ? address.split(':').slice(0, 4).join(':') : address
}

/** Адреса в домашней сети, 192.168… первыми. */
export function networkAddresses(): string[] {
  const isHome = (address: string) => Number(address.startsWith('192.168.'))
  return Object.values(networkInterfaces())
    .flatMap((list) => list ?? [])
    .filter(
      ({ family, internal, address }) => family === 'IPv4' && !internal && !address.startsWith('169.254.'),
    )
    .map(({ address }) => address)
    .sort((a, b) => isHome(b) - isHome(a))
}
