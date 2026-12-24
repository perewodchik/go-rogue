// Адреса начинаются с #, а не с #/: старые ссылки вида #g/<партия> должны открываться.
import { type DistrictId, districts } from '@tropa/content'
import type { HistoryKind } from '@tropa/protocol'
import { isDebug } from '../platform/index.ts'
import type { AccountTab, BookPlace, Route } from './places.ts'

export interface Address {
  route: Route
  /** Адрес ведёт к столу: партия по ссылке или запись поверх вкладки «Играть». */
  game?: string
  /** Что останется в строке браузера. */
  hash: string
}

const PLAY_SECTIONS = ['friend', 'live', 'fox'] as const
const ACCOUNT_TABS: readonly AccountTab[] = ['games', 'skills', 'settings', 'login', 'join']

const decode = (text: string): string => {
  try {
    return decodeURIComponent(text)
  } catch {
    return text
  }
}

/** Разделы, которые переехали: прежние ссылки и закладки открывают новое место. */
const MOVED: Record<string, string> = { 'play/bots': 'dev/bots' }

/** Неизвестное превращается в тропу. */
export function parseAddress(address: string): Address {
  const hash = MOVED[address] ?? address
  const [screen, ...args] = hash.split('/').map(decode)
  if (screen === 'g') return { route: { screen: 'play' }, game: args[0] ?? '', hash }
  const route = parseRoute(screen!, args)
  return route ? { route, hash } : { route: { screen: 'trail' }, hash: 'trail' }
}

function parseRoute(screen: string, [first, second]: string[]): Route | null {
  switch (screen) {
    case 'trail': {
      const known = districts.some(({ id }) => id === first)
      return { screen, ...(known && { district: first as DistrictId }) }
    }
    case 'book':
      return { screen, place: bookPlace(first, second) }
    case 'drills':
    case 'studio':
      return { screen }
    case 'play': {
      const section = PLAY_SECTIONS.find((known) => known === first)
      return { screen, ...(section && { section }) }
    }
    case 'me': {
      const tab = ACCOUNT_TABS.find((known) => known === first)
      return {
        screen: 'account',
        ...(tab && { tab }),
        ...(tab === 'games' && second && { kind: second as HistoryKind }),
      }
    }
    case 'dev':
      // Игроку на чужом адресе инструменты не показываем.
      return isDebug() ? { screen, ...(first && { tool: first }), ...(second && { page: second }) } : null
    default:
      return null
  }
}

function bookPlace(shelf?: string, at?: string): BookPlace {
  if (shelf === 'notes') return at ? { shelf, at } : { shelf }
  if (shelf === 'manual') return at ? { shelf, page: at } : { shelf }
  return { shelf: 'all' }
}

export function formatRoute(route: Route): string {
  const parts = partsOf(route).filter((part) => part !== undefined)
  return parts.map(encodeURIComponent).join('/')
}
function partsOf(route: Route): [string, ...(string | undefined)[]] {
  switch (route.screen) {
    case 'trail':
      return ['trail', route.district]
    case 'book': {
      const { place } = route
      if (place.shelf === 'all') return ['book']
      return ['book', place.shelf, place.shelf === 'notes' ? place.at : place.page]
    }
    case 'play':
      return ['play', route.section]
    case 'account':
      return ['me', route.tab, route.kind]
    case 'dev':
      return ['dev', route.tool, route.page]
    default:
      return [route.screen]
  }
}
export const gameHash = (id: string): string => `g/${encodeURIComponent(id)}`
/** Адрес партии целиком: его отправляют другу. */
export const gameUrl = (id: string): string =>
  `${location.href.split(/[?#]/)[0]!.replace(/index\.html$/, '')}#${gameHash(id)}`
