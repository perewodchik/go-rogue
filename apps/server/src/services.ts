// Всё, что умеет сервер, без сети. Разделы получают отсюда только то, что им нужно.
import { Accounts } from './accounts/accounts.ts'
import { Guests } from './accounts/guests.ts'
import { Advisor } from './advice/advisor.ts'
import { findKatago } from './advice/places.ts'
import { Feedback } from './feedback/feedback.ts'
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
  feedback: Feedback
  advisor: Advisor
  foxes: Foxes
  limit: Limit
  stop(): void
}

export function startServices({ data, proxy }: Settings): Services {
  const store = openStore(data)
  const accounts = new Accounts(store)
  const guests = new Guests(store)
  const history = new History(store)
  const rooms = new Rooms(store, history)
  const foxLogins = new FoxLogins(store)

  const sweep = () => {
    accounts.sweep()
    guests.sweep()
    foxLogins.sweep()
  }
  sweep()
  setInterval(() => {
    try {
      sweep()
    } catch (error) {
      console.error(error)
    }
  }, SWEEP_EVERY).unref()
  rooms.start()
  const advisor = new Advisor(findKatago())
  const foxes = new Foxes(readFoxAddress(process.env['TROPA_FOX'], proxy), foxLogins)

  return {
    store,
    accounts,
    guests,
    history,
    rooms,
    games: new Games(rooms),
    owners: new Owners(rooms, history),
    feedback: new Feedback(data),
    advisor,
    foxes,
    limit: createLimiter(),
    stop: () => {
      rooms.stop()
      advisor.stop()
      foxes.stop()
    },
  }
}
