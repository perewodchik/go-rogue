// Последние партии: с персонажами, с друзьями, с OGS, из файлов.
import { note } from '../platform/index.ts'
import { changeSaved, getSaved } from './saved/store.ts'
import type { Saved, SavedGame } from './saved/types.ts'
import { newId } from './saved/v1.ts'

const MOST_GAMES = 60

type NewGameRecord = Omit<SavedGame, 'id' | 'at'> & { id?: string; at?: number }
type AddListener = (game: SavedGame) => void
const listeners = new Set<AddListener>()
/** Партия закончена: в ней ищут приёмы, и она уходит в историю на сервере. */
export function onGameAdded(listener: AddListener): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Повтор с тем же номером обновляет запись. */
export function addGame(record: NewGameRecord): SavedGame {
  const game = { ...record, id: record.id || newId(), at: record.at || Date.now() } as SavedGame
  const known = getSaved().games.some(({ id }) => id === game.id)
  changeSaved(({ games }) => {
    const list = known
      ? games.map((old) => (old.id === game.id ? { ...old, ...game } : old))
      : [game, ...games]
    return { games: list.slice(0, MOST_GAMES) }
  })
  // Повтор только дополняет запись: сама партия закончилась раньше.
  if (!known) tellGame(game)
  for (const listener of listeners) listener(game)
  return game
}
function tellGame({ kind, foe, who, won, sum, n, me, rec }: SavedGame): void {
  const moves = rec?.log.map(([color, point]) => `${color}${point ?? '--'}`)
  const result =
    typeof sum === 'object' ? sum?.t.replace(/\{(\w+)\}/g, (_, key: string) => String(sum.v?.[key])) : sum
  const count = moves?.length
  note('game', { kind, foe, who, won, result, size: n, me, count, moves: moves?.join(' ') })
}
export const findGame = (state: Saved, id: string): SavedGame | undefined =>
  state.games.find((game) => game.id === id)
