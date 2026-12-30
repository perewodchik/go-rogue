// Сыгранные партии. Лежат отдельно от прогресса игрока и копятся между запусками.
import type { PersonId } from '@tropa/content'
import type { Color } from '@tropa/go'
import { create } from 'zustand'
import { readJson, writeJson } from '../../../platform/index.ts'
import { printOf } from './bots.ts'
import type { PlayerId } from './players.ts'

/** Партия, которую можно открыть на доске. */
export interface PlayedGame {
  /** Когда закончилась. Он же номер партии. */
  at: number
  size: number
  black: PlayerId
  white: PlayerId
  winner: Color
  /** Разница в очках. null: проигравший сдался. */
  margin: number | null
  count: number
  /** Ходы одной строкой. Пусто: партия старая, от неё остался только итог. */
  moves: string
}
export interface BotGame extends PlayedGame {
  black: PersonId
  white: PersonId
}
export interface Ledger {
  /** С какой силой играли эти партии. */
  prints: Partial<Record<string, string>>
  games: BotGame[]
}

const KEY = 'tropa.bots.v1'
/** Столько последних партий на каждой доске можно пролистать. */
const KEPT = 60

/** Бота настроили иначе: его старые партии не считаются. */
export function relevant({ prints, games }: Ledger, print = printOf): BotGame[] {
  const same = (id: string) => prints[id] !== undefined && prints[id] === print(id)
  return games.filter(({ black, white }) => same(black) && same(white))
}
export function trimmed(games: readonly BotGame[]): BotGame[] {
  const later = new Map<number, number>()
  return games
    .toReversed()
    .map((game) => {
      const count = (later.get(game.size) ?? 0) + 1
      later.set(game.size, count)
      return count > KEPT && game.moves ? { ...game, moves: '' } : game
    })
    .toReversed()
}

function read(): BotGame[] {
  const saved = readJson<Partial<Ledger>>(KEY)
  if (!saved?.prints || !Array.isArray(saved.games)) return []
  // Раньше играли только на 9×9 и размер не записывали.
  return relevant(saved as Ledger).map((game) => ({ ...game, size: game.size ?? 9 }))
}

export const useLedger = create<{ games: BotGame[] }>()(() => ({ games: [] }))
/** Счёт мог пополниться в соседнем окне, поэтому перед показом и записью читаем заново. */
export const reloadLedger = (): void => useLedger.setState({ games: read() })

/** Время новой партии. По нему партии различают, поэтому оно всегда больше прежнего. */
export const freshMoment = (): number =>
  Math.max(Date.now(), (useLedger.getState().games.at(-1)?.at ?? 0) + 1)
export function addBotGame(game: BotGame): void {
  const games = trimmed([...read(), game])
  const ids = new Set(games.flatMap(({ black, white }) => [black, white]))
  writeJson(KEY, { prints: Object.fromEntries([...ids].map((id) => [id, printOf(id)])), games })
  useLedger.setState({ games })
}
export function clearLedger(): void {
  writeJson(KEY, null)
  useLedger.setState({ games: [] })
}
