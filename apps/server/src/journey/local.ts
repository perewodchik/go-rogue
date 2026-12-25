// Дома события лежат в своём файле, а не в базе с аккаунтами: их много, и терять их не страшно.
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { type Run, JOURNEY_TABLES } from './Journeys.ts'

export const JOURNEY_FILE = 'journey.db'

export function localRun(folder: string): { run: Run; close(): void } {
  mkdirSync(folder, { recursive: true })
  const db = new DatabaseSync(join(folder, JOURNEY_FILE))
  db.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA busy_timeout = 4000;')
  for (const table of JOURNEY_TABLES) db.exec(table)
  return {
    run: (...queries) =>
      Promise.resolve(
        queries.map(({ text, values }) => db.prepare(text).all(...values) as object[]),
      ) as ReturnType<Run>,
    close: () => db.close(),
  }
}
