/**
 * Переходы между версиями базы по порядку. Номер версии лежит в PRAGMA user_version.
 * Готовые переходы не меняйте: чтобы изменить базу, допишите новый в конец.
 */
export const MIGRATIONS: readonly string[] = [
  // 1. Первые таблицы. У самых старых баз номера нет, поэтому здесь IF NOT EXISTS.
  `
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY, login TEXT NOT NULL, key TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
    face TEXT NOT NULL, lang TEXT NOT NULL, pass TEXT NOT NULL, created INTEGER NOT NULL,
    state TEXT, rev INTEGER NOT NULL DEFAULT 0, state_at INTEGER NOT NULL DEFAULT 0
  ) STRICT;

  CREATE TABLE IF NOT EXISTS sessions (
    hash TEXT PRIMARY KEY, user INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created INTEGER NOT NULL, seen INTEGER NOT NULL
  ) STRICT;
  CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user);

  CREATE TABLE IF NOT EXISTS guests (
    id INTEGER PRIMARY KEY, hash TEXT NOT NULL UNIQUE, name TEXT NOT NULL DEFAULT '',
    face TEXT NOT NULL DEFAULT 'hero-a', created INTEGER NOT NULL, seen INTEGER NOT NULL
  ) STRICT;

  CREATE TABLE IF NOT EXISTS games (
    id TEXT PRIMARY KEY, phase TEXT NOT NULL, b TEXT, w TEXT, host TEXT, invited TEXT,
    at INTEGER NOT NULL, data TEXT NOT NULL
  ) STRICT;
  CREATE INDEX IF NOT EXISTS games_b ON games(b, phase);
  CREATE INDEX IF NOT EXISTS games_w ON games(w, phase);
  CREATE INDEX IF NOT EXISTS games_host ON games(host, phase);
  CREATE INDEX IF NOT EXISTS games_invited ON games(invited, phase);
  CREATE INDEX IF NOT EXISTS games_phase ON games(phase, at);

  CREATE TABLE IF NOT EXISTS history (
    n INTEGER PRIMARY KEY, id TEXT NOT NULL, owner TEXT NOT NULL, kind TEXT NOT NULL,
    at INTEGER NOT NULL, data TEXT NOT NULL, rec TEXT, UNIQUE (owner, id)
  ) STRICT;
  CREATE INDEX IF NOT EXISTS history_list ON history(owner, at DESC);
  CREATE INDEX IF NOT EXISTS history_id ON history(id);
  `,
  // 2. Запомненные входы в Fox. hash: отпечаток метки браузера, box: зашифрованный вход.
  `
  CREATE TABLE fox_logins (hash TEXT PRIMARY KEY, box BLOB NOT NULL, seen INTEGER NOT NULL) STRICT;
  `,
  // 3. Хозяева сайта и уже сработавшие ключи. Своя таблица: старые копии в облаке её просто не заметят.
  `
  CREATE TABLE admins (
    user INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, since INTEGER NOT NULL
  ) STRICT;
  CREATE TABLE admin_keys (hash TEXT PRIMARY KEY) STRICT;
  `,
  // 4. Ключ хозяина для скрипта, который читает замечания. У каждого хозяина один.
  `
  CREATE TABLE remark_keys (
    user INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, hash TEXT NOT NULL UNIQUE
  ) STRICT;
  `,
]
