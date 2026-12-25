// Всё, что умеет сервер, без сети. Разделы получают отсюда только то, что им нужно.
import { Accounts } from './accounts/accounts.ts'
import { Guests } from './accounts/guests.ts'
import { Advisor } from './advice/advisor.ts'
import { findKatago } from './advice/places.ts'
import { Feedback } from './feedback/feedback.ts'
import type { Remarks } from './feedback/remarks.ts'
import type { FoxDesk } from './fox/desk.ts'
import { Foxes } from './fox/Foxes.ts'
import { FoxLogins } from './fox/FoxLogins.ts'
import { readFoxAddress } from './fox/settings.ts'
import { Games } from './games/games.ts'
import { History } from './games/history.ts'
import { Owners } from './games/owners.ts'
import { Rooms } from './games/rooms.ts'
import { createLimiter, type Limit } from './http/limiter.ts'
import type { Settings } from './settings.ts'
import { openStore, type Store } from './store/store.ts'

const SWEEP_EVERY = 6 * 3600e3

export interface Services {
  store: Store
  accounts: Accounts
  guests: Guests
  history: History
  rooms: Rooms
  games: Games
  owners: Owners
  feedback: Remarks
  advisor: Advisor
  foxes: FoxDesk
  limit: Limit
  /** Убирает устаревшее. */
  sweep(): void
  stop(): void
}

/** Сервер на одном компьютере: база и замечания лежат в папке. */
export function startServices({ data, proxy }: Settings): Services {
  const services = createServices(openStore(data), new Feedback(data), proxy)
  services.sweep()
  setInterval(() => {
    try {
      services.sweep()
    } catch (error) {
      console.error(error)
    }
  }, SWEEP_EVERY).unref()
  services.rooms.start()
  return services
}

/** makeFoxes: в облаке сеансы Fox устроены иначе. */
export function createServices(
  store: Store,
  feedback: Remarks,
  proxy: boolean,
  makeFoxes?: (logins: FoxLogins) => FoxDesk,
): Services {
  const accounts = new Accounts(store)
  const guests = new Guests(store)
  const history = new History(store)
  const rooms = new Rooms(store, history)
  const foxLogins = new FoxLogins(store)

  const advisor = new Advisor(findKatago())
  const foxes =
    makeFoxes?.(foxLogins) ?? new Foxes(readFoxAddress(process.env['TROPA_FOX'], proxy), foxLogins)

  return {
    store,
    accounts,
    guests,
    history,
    rooms,
    games: new Games(rooms),
    owners: new Owners(rooms, history),
    feedback,
    advisor,
    foxes,
    limit: createLimiter(),
    sweep: () => {
      accounts.sweep()
      guests.sweep()
      foxLogins.sweep()
    },
    stop: () => {
      rooms.stop()
      advisor.stop()
      foxes.stop()
    },
  }
}
