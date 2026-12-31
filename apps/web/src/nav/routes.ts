// Какой экран открывает адрес и какой адрес у экрана. Старые ссылки вида #g/<партия> должны открываться.
import { type DistrictId, districts, people, type PersonId } from '@tropa/content'
import type { HistoryKind } from '@tropa/protocol'
import { isDebug } from '../platform/index.ts'
import type { AccountTab, BookPlace, Route } from './places.ts'

export interface Address {
  route: Route
  /** Адрес ведёт к столу: партия по ссылке или запись поверх вкладки «Играть». */
  game?: string
  /** Шаг тропы из адреса (/trail/2.12): после обновления страницы открывается тот же урок. */
  step?: string
  /** Что останется в строке браузера. */
  path: string
}

const PLAY_SECTIONS = ['friend', 'live', 'fox'] as const
const ACCOUNT_TABS: readonly AccountTab[] = ['games', 'skills', 'studio', 'settings', 'login', 'join']

const decode = (text: string): string => {
  try {
    return decodeURIComponent(text)
  } catch {
    return text
  }
}

/** Разделы, которые переехали: прежние ссылки и закладки открывают новое место. */
const MOVED: Record<string, string> = { 'play/bots': 'dev/bots', studio: 'me/studio' }

function findTrailStep(id?: string): DistrictId | undefined {
  if (!id) return undefined
  return districts.find((d) => d.steps.some((s) => s.id === id))?.id
}

/** Неизвестное превращается в тропу. */
export function parseAddress(address: string): Address {
  const path = MOVED[address] ?? address
  const [screen, ...args] = path.split('/').map(decode)
  if (screen === 'g') return { route: { screen: 'play' }, game: args[0] ?? '', path }
  if (screen === 'trail') {
    const stepId = findTrailStep(args[1]) ? args[1] : findTrailStep(args[0]) ? args[0] : undefined
    const district = findTrailStep(stepId)
    if (stepId && district) return { route: { screen: 'trail', district }, step: stepId, path }
  }
  const route = parseRoute(screen!, args)
  return route ? { route, path } : { route: { screen: 'trail' }, path: 'trail' }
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
      if (first === 'life') return { screen, life: second === 'senseis' ? second : 'cho' }
      return first === 'course' ? { screen, course: true, ...(second && { lesson: second }) } : { screen }
    case 'play': {
      const section = PLAY_SECTIONS.find((known) => known === first)
      const rival = first && first in people ? (first as PersonId) : undefined
      return { screen, ...(section && { section }), ...(rival && { rival }) }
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
    case 'drills':
      if (route.life) return ['drills', 'life', route.life === 'cho' ? undefined : route.life]
      return ['drills', route.course && 'course', route.lesson]
    case 'play':
      return ['play', route.section ?? route.rival]
    case 'account':
      return ['me', route.tab, route.kind]
    case 'dev':
      return ['dev', route.tool, route.page]
  }
}
export const gamePath = (id: string): string => `g/${encodeURIComponent(id)}`
