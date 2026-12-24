// История: по записи каждому, кто играл. Партии по ссылке записывает сервер, остальные присылает браузер.
import { otherColor } from '@tropa/go'
import type { GameRecord, HistoryItem, HistoryKind, HistoryPage, OpenRecord } from '@tropa/protocol'
import type { PlayerKey } from '../accounts/player.ts'
import { need } from '../fault.ts'
import type { Store } from '../store/store.ts'
import { type NoteRequest, readNote } from './note.ts'
import { finalStones } from './position.ts'
import { type GameState, isId, newId } from './state.ts'
import { GONE, isUser } from './view.ts'

const PAGE = 30
const MAX_ITEMS = 20000
const FOREVER = 9e15
const KINDS: readonly (string | null | undefined)[] = ['bot', 'friend', 'guest', 'ogs', 'fox', 'sgf']

interface Row {
  id: string
  owner: PlayerKey
  kind: HistoryKind
  at: number
  data: string
  rec: string
}
type Saved = Omit<HistoryItem, 'id' | 'kind' | 'at' | 'rec'>
export interface HistoryFilter {
  kind?: string | null
  before?: number
  limit?: number
}
/** По записи видно, чья она, но наружу ключ не уходит. */
type OwnedRecord = Omit<OpenRecord, 'mine'> & { owner: PlayerKey }

/** Партия по ссылке хранится у сервера целиком: её всегда можно открыть. */
const isPlayedHere = (kind: HistoryKind) => kind === 'friend' || kind === 'guest'

export class History {
  private readonly store: Store

  constructor(store: Store) {
    this.store = store
  }

  page(owner: PlayerKey, { kind, before, limit = PAGE }: HistoryFilter): Omit<HistoryPage, 'kinds'> {
    const only = kind && KINDS.includes(kind) ? kind : null
    const rows = this.store.all<Omit<Row, 'rec' | 'owner'> & { r: number }>(
      `SELECT id, kind, at, data, rec IS NOT NULL AS r FROM history
        WHERE owner = ? AND at < ? AND (? IS NULL OR kind = ?) ORDER BY at DESC, n DESC LIMIT ?`,
      owner,
      before || FOREVER,
      only,
      only,
      limit + 1,
    )
    const items = rows.slice(0, limit).map((row): HistoryItem => {
      const data = JSON.parse(row.data) as Saved
      return { id: row.id, kind: row.kind, at: row.at, ...data, rec: !!row.r || isPlayedHere(row.kind) }
    })
    return { items, more: rows.length > limit }
  }

  countKinds(owner: PlayerKey): HistoryPage['kinds'] {
    const sql = 'SELECT kind, count(*) AS k FROM history WHERE owner = ? GROUP BY kind'
    const rows = this.store.all<{ kind: HistoryKind; k: number }>(sql, owner)
    return Object.fromEntries(rows.map(({ kind, k }) => [kind, k]))
  }

  /** Вся история с ходами, для выгрузки. */
  everything(owner: PlayerKey): object[] {
    const all: object[] = []
    let before = 0
    for (;;) {
      const { items, more } = this.page(owner, { before, limit: 200 })
      for (const item of items) {
        const record = isPlayedHere(item.kind) ? null : this.record(item.id, owner)
        all.push(record?.owner === owner ? { ...item, rec: record.rec } : item)
      }
      if (!more || all.length >= MAX_ITEMS) return all
      before = items.at(-1)!.at
    }
  }

  /** Партия с персонажем, с OGS или из файла. Повтор не создаёт вторую запись. */
  add(owner: PlayerKey, request: NoteRequest): string {
    const note = readNote(request)
    need(note, 'terms')
    const id = isId(request.id) ? request.id : newId()
    const known =
      this.store.one('SELECT 1 FROM history WHERE owner = ? AND id = ?', owner, id) ??
      this.store.one('SELECT 1 FROM games WHERE id = ?', id)
    if (known) return id
    const count = this.store.one<{ k: number }>('SELECT count(*) AS k FROM history WHERE owner = ?', owner)!
    need(count.k < MAX_ITEMS, 'many_games', 409)
    this.store.run(
      'INSERT INTO history (id, owner, kind, at, data, rec) VALUES (?, ?, ?, ?, ?, ?)',
      id,
      owner,
      note.kind,
      note.at,
      JSON.stringify(note.data),
      note.rec && JSON.stringify(note.rec),
    )
    return id
  }

  /** Одну партию OGS могут хранить оба игрока: своя запись важнее. */
  record(id: string, reader: PlayerKey | null): OwnedRecord | null {
    if (!isId(id)) return null
    const row = this.store.one<Row>(
      `SELECT owner, id, kind, at, data, rec FROM history
        WHERE id = ? AND rec IS NOT NULL ORDER BY owner <> ?, n LIMIT 1`,
      id,
      reader ?? '',
    )
    if (!row) return null
    const { owner, kind, at } = row
    const by = isUser(owner)
      ? this.store.one<NonNullable<OpenRecord['by']>>(
          'SELECT name, face FROM users WHERE id = ?',
          Number(owner.slice(1)),
        )
      : undefined
    const data = JSON.parse(row.data) as Saved
    return { id: row.id, kind, at, ...data, rec: JSON.parse(row.rec) as GameRecord, by: by ?? null, owner }
  }

  /** Партия по ссылке закончилась. Отменённую не запоминаем. */
  remember(game: GameState): void {
    const { result, seats } = game
    if (!result || result.by === 'cancel') return
    const pos = finalStones(game.n, game.setup, game.moves)
    for (const color of ['B', 'W'] as const) {
      const me = seats[color]
      const foe = seats[otherColor(color)]
      if (!me || !foe || me.who === GONE) continue
      const data: Saved = {
        who: foe.name,
        face: foe.face,
        won: result.winner ? result.winner === color : null,
        result,
        n: game.n,
        me: color,
        len: game.moves.length,
        pos,
      }
      this.store.run(
        'INSERT OR IGNORE INTO history (id, owner, kind, at, data) VALUES (?, ?, ?, ?, ?)',
        game.id,
        me.who,
        isUser(foe.who) ? 'friend' : 'guest',
        game.ended,
        JSON.stringify(data),
      )
    }
  }

  /** Соперник завёл аккаунт: теперь это партия с другом. */
  foeJoined(game: string, foe: PlayerKey): void {
    const sql = "UPDATE history SET kind = 'friend' WHERE id = ? AND kind = 'guest' AND owner <> ?"
    this.store.run(sql, game, foe)
  }
  move(from: PlayerKey, to: PlayerKey): void {
    this.store.run('UPDATE OR IGNORE history SET owner = ? WHERE owner = ?', to, from)
  }

  /** Соперник удалил аккаунт: партия остаётся, но уже без имени. */
  hideFoe(game: string, foe: PlayerKey): void {
    const sql = 'SELECT n, data FROM history WHERE id = ? AND owner <> ?'
    for (const { n, data } of this.store.all<{ n: number; data: string }>(sql, game, foe)) {
      const hidden = { ...(JSON.parse(data) as Saved), who: '', face: null, gone: true }
      this.store.run('UPDATE history SET data = ? WHERE n = ?', JSON.stringify(hidden), n)
    }
  }
  clear(owner: PlayerKey): void {
    this.store.run('DELETE FROM history WHERE owner = ?', owner)
  }
}
