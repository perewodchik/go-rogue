// Партии в базе. Сама партия лежит целиком в data, остальные колонки нужны для поиска.
import type { PlayerKey } from '../accounts/player.ts'
import type { Store } from '../store/store.ts'
import type { GameState } from './state.ts'

const FORTNIGHT = 14 * 864e5
const parse = (row: { data: string }) => JSON.parse(row.data) as GameState
const marks = (list: unknown[]) => list.map(() => '?').join(',')

export class GameTable {
  private readonly store: Store

  constructor(store: Store) {
    this.store = store
  }

  read(id: string): GameState | null {
    const row = this.store.one<{ data: string }>('SELECT data FROM games WHERE id = ?', id)
    return row ? parse(row) : null
  }

  save(game: GameState): void {
    this.store.run(
      `INSERT INTO games (id, phase, b, w, host, invited, at, data) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT (id) DO UPDATE SET phase = excluded.phase, b = excluded.b, w = excluded.w,
          host = excluded.host, invited = excluded.invited, at = excluded.at, data = excluded.data`,
      game.id,
      game.phase,
      game.seats.B?.who ?? null,
      game.seats.W?.who ?? null,
      game.host.who,
      game.reserved,
      Date.now(),
      JSON.stringify(game),
    )
  }

  /** Незаконченные партии этого браузера и приглашения сыграть ещё. */
  openOf(keys: PlayerKey[]): GameState[] {
    if (!keys.length) return []
    const list = marks(keys)
    const rows = this.store.all<{ data: string }>(
      `SELECT data FROM games WHERE phase <> 'end' AND (b IN (${list}) OR w IN (${list}) OR host IN (${list})
        OR (invited IN (${list}) AND phase = 'wait')) ORDER BY at DESC LIMIT 30`,
      ...keys,
      ...keys,
      ...keys,
      ...keys,
    )
    return rows.map(parse)
  }

  countOpen(who: PlayerKey): number {
    const sql = "SELECT count(*) AS k FROM games WHERE phase <> 'end' AND (b = ? OR w = ? OR host = ?)"
    return this.store.one<{ k: number }>(sql, who, who, who)!.k
  }

  /** Все партии, где человек сидит, позвал или приглашён. */
  idsOf(who: PlayerKey): string[] {
    const sql = 'SELECT id FROM games WHERE b = ? OR w = ? OR host = ? OR invited = ?'
    return this.store.all<{ id: string }>(sql, who, who, who, who).map(({ id }) => id)
  }

  playing(): string[] {
    return this.store
      .all<{ id: string }>("SELECT id FROM games WHERE phase IN ('play', 'score')")
      .map(({ id }) => id)
  }

  /** Убирает приглашения, на которые две недели никто не пришёл, и отменённые партии. */
  sweep(): void {
    const old = Date.now() - FORTNIGHT
    this.store.run("DELETE FROM games WHERE phase = 'wait' AND at < ?", old)
    this.store.run(`DELETE FROM games WHERE phase = 'end' AND data LIKE '%"by":"cancel"%' AND at < ?`, old)
  }
}
