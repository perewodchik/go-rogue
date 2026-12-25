// Postgres в Neon через их адрес для запросов: обычный fetch, без драйвера и без постоянного соединения.
import { gunzipSync, gzipSync } from 'node:zlib'
import { JOURNEY_TABLES, type Run } from '../journey/Journeys.ts'
import type { Change, Ledger, Look } from './ledger.ts'

type Value = string | number | null
export type Row = Record<string, string | null>
interface Query {
  query: string
  params: Value[]
}
/** Запросы выполняются по порядку, все вместе. */
export type Ask = (...queries: Query[]) => Promise<Row[][]>

const TIMEOUT = 15e3

export function neonAsk(connection: string): Ask {
  const address = `https://${new URL(connection).hostname}/sql`
  return async (...queries) => {
    const response = await fetch(address, {
      method: 'POST',
      headers: { 'Neon-Connection-String': connection, 'Neon-Raw-Text-Output': 'true' },
      body: JSON.stringify({ queries }),
      signal: AbortSignal.timeout(TIMEOUT),
    })
    if (!response.ok)
      throw new Error(`База ответила ${response.status}: ${(await response.text()).slice(0, 300)}`)
    return ((await response.json()) as { results: { rows: Row[] }[] }).results.map(({ rows }) => rows)
  }
}

export const sql = (query: string, ...params: Value[]): Query => ({ query, params })

const pack = (data: Uint8Array): string => gzipSync(data).toString('base64')
const unpack = (row: Row): Change => ({
  seq: Number(row['seq']),
  data: gunzipSync(Buffer.from(row['data']!, 'base64')),
})

const TABLES = [
  `CREATE TABLE IF NOT EXISTS tropa_log (
    seq bigint PRIMARY KEY, data text NOT NULL, at timestamptz NOT NULL DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS tropa_snapshot (
    seq bigint PRIMARY KEY, data text NOT NULL, at timestamptz NOT NULL DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS tropa_company (
    instance text PRIMARY KEY, data text NOT NULL, seen timestamptz NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS tropa_remarks (
    no bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, at timestamptz NOT NULL DEFAULT now(),
    owner text NOT NULL, note text NOT NULL, shot text, done text)`,
  'CREATE INDEX IF NOT EXISTS tropa_remarks_owner ON tropa_remarks (owner)',
  ...JOURNEY_TABLES,
]

export const makeTables = async (ask: Ask): Promise<void> => {
  const make = () => ask(...TABLES.map((table) => sql(table)))
  // Две копии могли создавать таблицы одновременно: второй раз они уже есть.
  await make().catch(make)
}

/** Postgres ждёт номера вместо знаков вопроса. */
export const neonRun =
  (ask: Ask): Run =>
  (...queries) =>
    ask(
      ...queries.map(({ text, values }) => {
        let at = 0
        return sql(
          text.replace(/\?/g, () => `$${++at}`),
          ...values,
        )
      }),
    )

export function neonLedger(ask: Ask): Ledger {
  return {
    async snapshot() {
      const [rows] = await ask(sql('SELECT seq, data FROM tropa_snapshot ORDER BY seq DESC LIMIT 1'))
      return rows![0] ? unpack(rows![0]) : null
    },
    async keepSnapshot({ seq, data }) {
      await ask(
        sql(
          `INSERT INTO tropa_snapshot (seq, data) VALUES ($1, $2)
            ON CONFLICT (seq) DO UPDATE SET data = excluded.data, at = now()`,
          seq,
          pack(data),
        ),
        sql('DELETE FROM tropa_snapshot WHERE seq < $1', seq),
        // Сутки журнал ещё нужен копиям, которые уже работают.
        sql(`DELETE FROM tropa_log WHERE seq <= $1 AND at < now() - interval '1 day'`, seq),
      )
    },
    async look(seq, instance, company): Promise<Look> {
      const [changes, others] = await ask(
        sql('SELECT seq, data FROM tropa_log WHERE seq > $1 ORDER BY seq', seq),
        sql(
          `SELECT data FROM tropa_company WHERE instance <> $1 AND seen > now() - interval '12 seconds'`,
          instance,
        ),
        ...(company === null
          ? []
          : [
              sql(
                `INSERT INTO tropa_company (instance, data, seen) VALUES ($1, $2, now())
                  ON CONFLICT (instance) DO UPDATE SET data = excluded.data, seen = now()`,
                instance,
                company,
              ),
              sql(`DELETE FROM tropa_company WHERE seen < now() - interval '1 hour'`),
            ]),
      )
      return { changes: changes!.map(unpack), others: others!.map((row) => row['data']!) }
    },
    async append({ seq, data }) {
      const [rows] = await ask(
        sql(
          'INSERT INTO tropa_log (seq, data) VALUES ($1, $2) ON CONFLICT DO NOTHING RETURNING seq',
          seq,
          pack(data),
        ),
      )
      return rows!.length > 0
    },
  }
}
