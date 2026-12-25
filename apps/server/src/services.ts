// Всё, что умеет сервер, без сети. Разделы получают отсюда только то, что им нужно.
import { Accounts } from './accounts/accounts.ts'
import { Admins } from './accounts/admins.ts'
import { Guests } from './accounts/guests.ts'
import { Advisor } from './advice/advisor.ts'
import { findKatago } from './advice/places.ts'
import { Feedback } from './feedback/feedback.ts'
import type { Remarks } from './feedback/remarks.ts'
import type { FoxDesk } from './fox/desk.ts'
import { Foxes } from './fox/Foxes.ts'
import { FoxLogins } from './fox/FoxLogins.ts'
import { FoxWeb } from './fox/FoxWeb.ts'
import { readFoxAddress, readFoxSite } from './fox/settings.ts'
import { Games } from './games/games.ts'
import { History } from './games/history.ts'
import { Owners } from './games/owners.ts'
import { Rooms } from './games/rooms.ts'
import { createLimiter, type Limit } from './http/limiter.ts'
import { Journeys, type Run } from './journey/Journeys.ts'
import { localRun } from './journey/local.ts'
import type { Settings } from './settings.ts'
import { openStore, type Store } from './store/store.ts'

const SWEEP_EVERY = 6 * 3600e3

export interface Services {
  store: Store
  accounts: Accounts
  admins: Admins
  guests: Guests
  history: History
  rooms: Rooms
  games: Games
  owners: Owners
  feedback: Remarks
  journeys: Journeys
  advisor: Advisor
  foxes: FoxDesk
  /** null: Fox здесь выключен. */
  foxWeb: FoxWeb | null
  limit: Limit
  /** Убирает устаревшее. */
  sweep(): void
  stop(): void
}

/** Сервер на одном компьютере: база и замечания лежат в папке. */
export function startServices({ data, proxy }: Settings): Services {
  const journey = localRun(data)
  const parts = { store: openStore(data), feedback: new Feedback(data), journey: journey.run }
  const services = createServices(parts, proxy)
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

/** Чем облако отличается от одного компьютера: где что лежит. */
export interface ServiceParts {
  store: Store
  feedback: Remarks
  journey: Run
}
/** makeFoxes: в облаке сеансы Fox устроены иначе. */
export function createServices(
  { store, feedback, journey }: ServiceParts,
  proxy: boolean,
  makeFoxes?: (logins: FoxLogins) => FoxDesk,
): Services {
  const accounts = new Accounts(store)
  const guests = new Guests(store)
  const journeys = new Journeys(journey)
  const history = new History(store)
  const rooms = new Rooms(store, history)
  const foxLogins = new FoxLogins(store)

  const advisor = new Advisor(findKatago())
  const foxes =
    makeFoxes?.(foxLogins) ?? new Foxes(readFoxAddress(process.env['TROPA_FOX'], proxy), foxLogins)

  const foxSite = readFoxSite(process.env['TROPA_FOX'], process.env['TROPA_FOX_WEB'])

  return {
    store,
    accounts,
    admins: new Admins(store),
    guests,
    history,
    rooms,
    games: new Games(rooms),
    owners: new Owners(rooms, history),
    feedback,
    journeys,
    advisor,
    foxes,
    foxWeb: foxSite === null ? null : new FoxWeb(foxSite),
    limit: createLimiter(),
    sweep: () => {
      accounts.sweep()
      guests.sweep()
      foxLogins.sweep()
      journeys.sweep().catch(console.error)
    },
    stop: () => {
      rooms.stop()
      advisor.stop()
      foxes.stop()
    },
  }
}
