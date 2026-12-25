// Почта Fox в Postgres.
import { type Ask, sql } from '../neon.ts'
import { type FoxMail, LETTER_LIFE, SILENCE } from './mail.ts'

const TABLES = [
  `CREATE TABLE IF NOT EXISTS tropa_fox (
    browser text PRIMARY KEY, holder text NOT NULL, box text, view text,
    seen timestamptz NOT NULL, till timestamptz NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS tropa_fox_mail (
    no bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, at timestamptz NOT NULL DEFAULT now(),
    receiver text NOT NULL, letter text NOT NULL)`,
  'CREATE INDEX IF NOT EXISTS tropa_fox_mail_receiver ON tropa_fox_mail (receiver)',
]
export const makeFoxTables = async (ask: Ask): Promise<void> => {
  const make = () => ask(...TABLES.map((table) => sql(table)))
  // Две копии могли создавать таблицы одновременно: второй раз они уже есть.
  await make().catch(make)
}

const seconds = (n: number) => `interval '${n} seconds'`
const CLAIM = `INSERT INTO tropa_fox (browser, holder, seen, till) VALUES ($1, $2, now(), now())
  ON CONFLICT (browser) DO UPDATE SET holder = excluded.holder, seen = now()
  WHERE tropa_fox.holder IN ('', excluded.holder) OR tropa_fox.seen < now() - ${seconds(SILENCE)}`
const KEEP = `UPDATE tropa_fox SET seen = now(), box = $3, view = $4, till = now() + $5::float8 * interval '1 second'
  WHERE browser = $1 AND holder = $2 RETURNING browser`
const RELEASE = KEEP.replace('SET', "SET holder = '',")
/** Письма забирает только тот, кто держит сеанс. */
const COLLECT = `DELETE FROM tropa_fox_mail WHERE receiver = $1
  AND EXISTS (SELECT 1 FROM tropa_fox WHERE browser = $1 AND holder = $2) RETURNING no, letter`
const POST = `INSERT INTO tropa_fox_mail (receiver, letter) SELECT $1::text, $2::text
  WHERE EXISTS (SELECT 1 FROM tropa_fox WHERE browser = $1
    AND (till > now() OR seen > now() - ${seconds(LETTER_LIFE)})) RETURNING no`

export function neonFoxMail(ask: Ask): FoxMail {
  return {
    async claim(browser, holder) {
      const [, rows] = await ask(
        sql(CLAIM, browser, holder),
        sql(
          `SELECT holder, view, CASE WHEN till > now() THEN box END AS box FROM tropa_fox WHERE browser = $1`,
          browser,
        ),
      )
      const row = rows![0]
      return { isMine: row?.['holder'] === holder, box: row?.['box'] ?? null, view: row?.['view'] ?? null }
    },
    async tend(browser, holder, state) {
      const [held, letters] = await ask(
        state
          ? sql(KEEP, browser, holder, state.box, state.view, state.life)
          : sql('SELECT browser FROM tropa_fox WHERE browser = $1 AND holder = $2', browser, holder),
        sql(COLLECT, browser, holder),
      )
      if (!held!.length) return null
      return letters!.toSorted((a, b) => Number(a['no']) - Number(b['no'])).map((row) => row['letter']!)
    },
    async release(browser, holder, { box, view, life }) {
      await ask(sql(RELEASE, browser, holder, box, view, life))
    },
    async drop(browser) {
      await ask(
        sql('DELETE FROM tropa_fox WHERE browser = $1', browser),
        sql('DELETE FROM tropa_fox_mail WHERE receiver = $1', browser),
      )
    },
    async post(browser, letter) {
      const [rows] = await ask(sql(POST, browser, letter))
      return rows![0] ? Number(rows![0]['no']) : null
    },
    async withdraw(no) {
      const [rows] = await ask(sql('DELETE FROM tropa_fox_mail WHERE no = $1 RETURNING no', no))
      return rows!.length > 0
    },
    async answer(to, letter) {
      await ask(sql('INSERT INTO tropa_fox_mail (receiver, letter) VALUES ($1, $2)', to, letter))
    },
    async takeAnswer(to) {
      const [rows] = await ask(sql('DELETE FROM tropa_fox_mail WHERE receiver = $1 RETURNING letter', to))
      return rows![0]?.['letter'] ?? null
    },
    async sweep() {
      await ask(
        sql(`DELETE FROM tropa_fox_mail WHERE at < now() - ${seconds(LETTER_LIFE)}`),
        sql(`DELETE FROM tropa_fox WHERE till < now() AND seen < now() - ${seconds(LETTER_LIFE)}`),
      )
    },
  }
}
