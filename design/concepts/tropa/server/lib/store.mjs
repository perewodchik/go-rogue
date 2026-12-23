// База: встроенный node:sqlite. Все запросы подготовлены, значения в текст SQL не попадают.
import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, login TEXT NOT NULL, key TEXT NOT NULL UNIQUE, name TEXT NOT NULL, face TEXT NOT NULL, lang TEXT NOT NULL, pass TEXT NOT NULL, created INTEGER NOT NULL, state TEXT, rev INTEGER NOT NULL DEFAULT 0, state_at INTEGER NOT NULL DEFAULT 0) STRICT;
  CREATE TABLE IF NOT EXISTS sessions (hash TEXT PRIMARY KEY, user INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, created INTEGER NOT NULL, seen INTEGER NOT NULL) STRICT;
  CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user);
  CREATE TABLE IF NOT EXISTS guests (id INTEGER PRIMARY KEY, hash TEXT NOT NULL UNIQUE, name TEXT NOT NULL DEFAULT '', face TEXT NOT NULL DEFAULT 'hero-a', created INTEGER NOT NULL, seen INTEGER NOT NULL) STRICT;
  CREATE TABLE IF NOT EXISTS games (id TEXT PRIMARY KEY, phase TEXT NOT NULL, b TEXT, w TEXT, host TEXT, invited TEXT, at INTEGER NOT NULL, data TEXT NOT NULL) STRICT;
  CREATE INDEX IF NOT EXISTS games_b ON games(b, phase); CREATE INDEX IF NOT EXISTS games_w ON games(w, phase); CREATE INDEX IF NOT EXISTS games_host ON games(host, phase); CREATE INDEX IF NOT EXISTS games_invited ON games(invited, phase); CREATE INDEX IF NOT EXISTS games_phase ON games(phase, at);
  CREATE TABLE IF NOT EXISTS history (n INTEGER PRIMARY KEY, id TEXT NOT NULL, owner TEXT NOT NULL, kind TEXT NOT NULL, at INTEGER NOT NULL, data TEXT NOT NULL, rec TEXT, UNIQUE (owner, id)) STRICT;
  CREATE INDEX IF NOT EXISTS history_list ON history(owner, at DESC); CREATE INDEX IF NOT EXISTS history_id ON history(id);
`

export function openStore(dir) {
  mkdirSync(dir, { recursive: true })
  const db = new DatabaseSync(join(dir, 'tropa.db')), ready = new Map()
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 4000; PRAGMA synchronous = NORMAL;'); db.exec(SCHEMA)
  const q = sql => { let s = ready.get(sql); if (!s) ready.set(sql, s = db.prepare(sql)); return s }
  let deep = 0
  return {
    db, dir,
    one: (sql, ...a) => q(sql).get(...a), all: (sql, ...a) => q(sql).all(...a), run: (sql, ...a) => q(sql).run(...a),
    tx(f) { if (deep) return f(); deep++; db.exec('BEGIN IMMEDIATE'); try { const r = f(); db.exec('COMMIT'); return r } catch (e) { db.exec('ROLLBACK'); throw e } finally { deep-- } },
    close: () => db.close(),
  }
}
