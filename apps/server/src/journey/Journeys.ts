// Где лежат заходы и события. Запросы одни и те же для SQLite дома и для Postgres в облаке:
// знаки «?» идут по порядку, поэтому каждая сторона подставляет значения по-своему.
import type { JourneyStep, NewSteps, StepData, Visit, VisitSteps } from '@tropa/protocol'

export type Value = string | number | null
export interface Query {
  text: string
  values: Value[]
}
type Row = Record<string, unknown>
export type Run = (...queries: Query[]) => Promise<Row[][]>

/** Кто прислал. */
export interface Sender {
  who: string | null
  login: string | null
  ip: string
}

export const JOURNEY_TABLES = [
  `CREATE TABLE IF NOT EXISTS tropa_visits (
    id text PRIMARY KEY, device text NOT NULL, who text, login text, ip text NOT NULL,
    info text NOT NULL, started bigint NOT NULL, seen bigint NOT NULL)`,
  'CREATE INDEX IF NOT EXISTS tropa_visits_seen ON tropa_visits (seen)',
  `CREATE TABLE IF NOT EXISTS tropa_steps (
    visit text NOT NULL, at bigint NOT NULL, name text NOT NULL, page text NOT NULL,
    data text NOT NULL, PRIMARY KEY (visit, at))`,
]

const KEEP = 180 * 864e5
const MOST_VISITS = 1000
/** Так называет себя браузер без окна: за ним программа, а не человек. */
const CHECK = '%HeadlessChrome/%'

const query = (text: string, ...values: Value[]): Query => ({ text, values })
const places = (count: number, one = '?') => Array.from({ length: count }, () => one).join(', ')
const parse = (text: unknown) => JSON.parse(String(text)) as StepData

export class Journeys {
  private readonly run: Run

  constructor(run: Run) {
    this.run = run
  }

  /** Порция может прийти дважды: события с тем же временем второй раз не пишем. */
  async add({ visit, device, info, steps }: NewSteps, { who, login, ip }: Sender): Promise<void> {
    if (!steps.length) return
    const now = Date.now()
    const rows = steps.flatMap(({ at, name, page, data }) => [
      visit,
      at,
      name,
      page,
      JSON.stringify(data ?? {}),
    ])
    await this.run(
      query(
        `INSERT INTO tropa_visits (id, device, who, login, ip, info, started, seen)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT (id) DO UPDATE SET who = COALESCE(excluded.who, tropa_visits.who),
            login = COALESCE(excluded.login, tropa_visits.login), ip = excluded.ip,
            info = excluded.info, seen = excluded.seen`,
        ...[visit, device, who, login, ip, JSON.stringify(info), now, now],
      ),
      query(
        `INSERT INTO tropa_steps (visit, at, name, page, data)
          VALUES ${places(steps.length, '(?, ?, ?, ?, ?)')} ON CONFLICT (visit, at) DO NOTHING`,
        ...rows,
      ),
    )
  }

  /** Последние заходы, новые сверху. */
  async visits(): Promise<Visit[]> {
    const [rows] = await this.run(
      query(
        `SELECT v.*, (SELECT count(*) FROM tropa_steps s WHERE s.visit = v.id) AS steps
          FROM tropa_visits v ORDER BY v.seen DESC LIMIT ${MOST_VISITS}`,
      ),
    )
    return rows!.map(({ info, started, seen, steps, ...row }) => ({
      ...(row as Pick<Visit, 'id' | 'device' | 'who' | 'login' | 'ip'>),
      info: parse(info),
      started: Number(started),
      seen: Number(seen),
      steps: Number(steps),
    }))
  }

  async steps(visits: string[]): Promise<VisitSteps[]> {
    if (!visits.length) return []
    const [rows] = await this.run(
      query(`SELECT * FROM tropa_steps WHERE visit IN (${places(visits.length)}) ORDER BY at`, ...visits),
    )
    return visits.map((visit) => ({
      visit,
      steps: rows!
        .filter((row) => row['visit'] === visit)
        .map(({ at, name, page, data }): JourneyStep => {
          return { at: Number(at), name: String(name), page: String(page), data: parse(data) }
        }),
    }))
  }

  /** Стереть выбранные заходы. */
  drop(visits: string[]): Promise<unknown> {
    return this.remove(`id IN (${places(visits.length)})`, ...visits)
  }
  /** Человек удалил аккаунт: пути с этим логином больше нет. */
  forget(login: string): Promise<unknown> {
    return this.remove('login = ?', login)
  }
  /** Старое и проверки сайта: новые приложение не шлёт, а прежние здесь стираются. */
  sweep(): Promise<unknown> {
    return this.remove('seen < ? OR info LIKE ?', Date.now() - KEEP, CHECK)
  }
  private remove(which: string, ...values: Value[]): Promise<unknown> {
    return this.run(
      query(`DELETE FROM tropa_steps WHERE visit IN (SELECT id FROM tropa_visits WHERE ${which})`, ...values),
      query(`DELETE FROM tropa_visits WHERE ${which}`, ...values),
    )
  }
}
