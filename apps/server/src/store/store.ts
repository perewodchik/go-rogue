// База: встроенный node:sqlite. Все запросы подготовлены, значения в текст SQL не попадают.
import { existsSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { constants, DatabaseSync, type Session, type SQLInputValue, type StatementSync } from 'node:sqlite'
import { MIGRATIONS } from './schema.ts'

export const STORE_FILE = 'tropa.db'
const PRAGMAS = `
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  PRAGMA busy_timeout = 4000;
  PRAGMA synchronous = NORMAL;
`

export class Store {
  private readonly db: DatabaseSync
  private readonly prepared = new Map<string, StatementSync>()
  private inTransaction = false
  /** Запись на весь запрос, см. beginUnit. */
  private unit: Session | null = null

  constructor(db: DatabaseSync) {
    this.db = db
  }

  /** Строки базы без типов, вид строки называет тот, кто написал запрос. */
  one<Row>(sql: string, ...values: SQLInputValue[]): Row | undefined {
    return this.prepare(sql).get(...values) as Row | undefined
  }
  all<Row>(sql: string, ...values: SQLInputValue[]): Row[] {
    return this.prepare(sql).all(...values) as Row[]
  }
  run(sql: string, ...values: SQLInputValue[]): { lastId: number } {
    return { lastId: Number(this.prepare(sql).run(...values).lastInsertRowid) }
  }

  /** Всё или ничего. Вложенный вызов входит в уже начатую запись. */
  transaction<T>(work: () => T): T {
    if (this.inTransaction) return work()
    this.inTransaction = true
    const [begin, commit, rollback] = this.unit
      ? ['SAVEPOINT work', 'RELEASE work', 'ROLLBACK TO work; RELEASE work']
      : ['BEGIN IMMEDIATE', 'COMMIT', 'ROLLBACK']
    this.db.exec(begin!)
    try {
      const result = work()
      this.db.exec(commit!)
      return result
    } catch (error) {
      this.db.exec(rollback!)
      throw error
    } finally {
      this.inTransaction = false
    }
  }

  /**
   * Одна запись на весь запрос: пока она открыта, изменения можно собрать, отдать другим
   * и только потом оставить у себя. Нужна в облаке, где копий сервера несколько.
   */
  beginUnit(): void {
    this.unit = this.db.createSession()
    this.db.exec('BEGIN IMMEDIATE')
  }
  /** Что изменилось с beginUnit. Пусто, если ничего. */
  unitChanges(): Uint8Array {
    return this.unit!.changeset()
  }
  endUnit(keep: boolean): void {
    this.unit!.close()
    this.unit = null
    this.db.exec(keep ? 'COMMIT' : 'ROLLBACK')
  }
  /** Изменения другой копии сервера. Они уже проверены там, поэтому каскады здесь выключены. */
  apply(changes: Uint8Array): void {
    this.db.exec('PRAGMA foreign_keys = OFF')
    const done = this.db.applyChangeset(changes, { onConflict: () => constants.SQLITE_CHANGESET_ABORT })
    this.db.exec('PRAGMA foreign_keys = ON')
    if (!done) throw new Error('Чужие изменения не подошли к этой копии базы')
  }

  /** Целая копия базы в новый файл. Можно делать, пока сервер работает. */
  copyTo(file: string): void {
    this.run('VACUUM INTO ?', file)
  }

  close(): void {
    this.db.close()
  }

  private prepare(sql: string): StatementSync {
    let statement = this.prepared.get(sql)
    if (!statement) this.prepared.set(sql, (statement = this.db.prepare(sql)))
    return statement
  }
}

/** beforeMigration: последнее, что делают с базой прежней версии. */
export function openStore(folder: string, beforeMigration?: (store: Store) => void): Store {
  mkdirSync(folder, { recursive: true })
  const db = new DatabaseSync(join(folder, STORE_FILE))
  db.exec(PRAGMAS)
  const store = new Store(db)
  beforeMigration?.(store)
  migrate(db, store, folder)
  return store
}

function migrate(db: DatabaseSync, store: Store, folder: string): void {
  const { user_version: version } = store.one<{ user_version: number }>('PRAGMA user_version')!
  if (version > MIGRATIONS.length)
    throw new Error(
      `База новее сервера: версия ${version}, а сервер знает ${MIGRATIONS.length}. Обновите сервер.`,
    )
  if (version === MIGRATIONS.length) return
  keepCopy(store, folder, version)
  store.transaction(() => {
    for (const migration of MIGRATIONS.slice(version)) db.exec(migration)
    db.exec(`PRAGMA user_version = ${MIGRATIONS.length}`)
  })
}

/** Прежде чем менять чужую базу, кладём рядом её копию. Пустой базе копия не нужна. */
function keepCopy(store: Store, folder: string, version: number): void {
  const used = store.one("SELECT 1 FROM sqlite_schema WHERE type = 'table' AND name = 'users'")
  const copy = join(folder, `tropa-before-v${version + 1}.db`)
  if (used && !existsSync(copy)) store.copyTo(copy)
}
