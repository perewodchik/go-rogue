// Кого показать в списке людей.
import type { Person } from './people.ts'

export interface Filter {
  /** Имя, логин, адрес или страна. */
  text: string
  /** checks: похоже на проверки сайта. Их список отдельный. */
  who: 'all' | 'accounts' | 'guests' | 'checks'
  when: 'all' | 'day' | 'week'
  device: 'all' | 'phone' | 'computer'
  /** short: заглянули и ушли. */
  size: 'all' | 'short' | 'long'
}
export const NO_FILTER: Filter = { text: '', who: 'all', when: 'all', device: 'all', size: 'all' }

/** Больше событий значит, что человек чем-то занялся. */
export const SHORT = 10
const DAY = 864e5
const SPANS = { day: DAY, week: 7 * DAY }

export const isEmpty = (filter: Filter): boolean =>
  !filter.text.trim() && filter.who + filter.when + filter.device + filter.size === 'all'.repeat(4)

export function filterPeople(people: readonly Person[], filter: Filter, now = Date.now()): Person[] {
  const { who, when, device, size } = filter
  const text = filter.text.trim().toLowerCase()
  return people.filter(({ name, login, visits, steps, last }) => {
    if (who !== 'all' && who !== 'checks' && (who === 'accounts') !== !!login) return false
    if (when !== 'all' && now - last > SPANS[when]) return false
    // Планшет держат в руках, как и телефон.
    if (
      device !== 'all' &&
      !visits.some(({ info }) => (info['device'] === 'computer') === (device === 'computer'))
    )
      return false
    if (size !== 'all' && (size === 'short') !== steps <= SHORT) return false
    const words = [name, login, ...visits.flatMap(({ ip, info }) => [ip, info['country']])]
    return (
      !text ||
      words.some((word) =>
        String(word ?? '')
          .toLowerCase()
          .includes(text),
      )
    )
  })
}
