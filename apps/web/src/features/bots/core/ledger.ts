// Сыгранные партии. Лежат отдельно от прогресса игрока и копятся между запусками.
import type { PersonId } from '@tropa/content'
import type { Color } from '@tropa/go'
import { create } from 'zustand'
import { readJson, writeJson } from '../../../platform/index.ts'
import { printOf } from './bots.ts'

export interface BotGame {
  /** Когда закончилась. Он же номер партии. */
  at: number
  black: PersonId
  white: PersonId
  winner: Color
  /** Разница в очках. null: проигравший сдался. */
  margin: number | null
  count: number
  /** Ходы одной строкой. Пусто: партия старая, от неё остался только итог. */
  moves: string
}
export interface Ledger {
  /** С какой силой играли эти партии. */
  prints: Partial<Record<string, string>>
  games: BotGame[]
}

const KEY = 'tropa.bots.v1'
/** Столько последних партий можно пролистать. */
const KEPT = 60

/** Бота настроили иначе: его старые партии не считаются. */
export function relevant({ prints, games }: Ledger, print = printOf): BotGame[] {
  const same = (id: string) => prints[id] !== undefined && prints[id] === print(id)
  return games.filter(({ black, white }) => same(black) && same(white))
}
export const trimmed = (games: readonly BotGame[]): BotGame[] =>
  games.map((game, i) => (i < games.length - KEPT && game.moves ? { ...game, moves: '' } : game))

function read(): BotGame[] {
  const saved = readJson<Partial<Ledger>>(KEY)
  return saved?.prints && Array.isArray(saved.games) ? relevant(saved as Ledger) : []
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
