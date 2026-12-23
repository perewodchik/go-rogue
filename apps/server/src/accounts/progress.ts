// Прогресс на сервере. Партии из него сразу попадают в историю.
import type { SavedState } from '@tropa/protocol'
import { Fault, need } from '../fault.ts'
import type { NoteRequest } from '../games/note.ts'
import type { Services } from '../services.ts'
import { showState } from './accounts.ts'
import { userKey } from './player.ts'

const MAX_GAMES = 200

export type Progress = ReturnType<typeof progressOf>

export function progressOf({ store, accounts, history }: Services) {
  function keepGames(user: number, games: unknown): void {
    if (!Array.isArray(games)) return
    for (const game of games.slice(0, MAX_GAMES) as (NoteRequest | null)[]) {
      if (!game || typeof game !== 'object' || !game.rec) continue
      try {
        history.add(userKey(user), game)
      } catch (error) {
        // Непонятная запись не мешает сохранить остальное.
        if (!(error instanceof Fault)) throw error
      }
    }
  }

  return {
    /** Первый прогресс нового аккаунта. */
    keep(user: number, state: unknown): number {
      requireState(state)
      return store.transaction(() => {
        const rev = accounts.saveState(user, state)
        keepGames(user, state.games)
        return rev
      })
    },
    /** rev: какую версию видел браузер. Успели сохранить с другого устройства: отдаём ту версию. */
    replace(user: number, state: unknown, rev: unknown): number {
      requireState(state)
      return store.transaction(() => {
        const now = accounts.byId(user)
        need(now, 'auth', 401)
        need(rev === now.rev, 'conflict', 409, { ...showState(now) })
        return this.keep(user, state)
      })
    },
  }
}

function requireState(state: unknown): asserts state is SavedState {
  need(state && typeof state === 'object' && !Array.isArray(state), 'json')
}
