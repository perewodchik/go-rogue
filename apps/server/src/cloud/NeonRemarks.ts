// Замечания в облаке: диска там нет, поэтому они лежат рядом с журналом в Postgres.
import type { FeedbackItem, NewFeedback, Remark, RemarkMore } from '@tropa/protocol'
import type { PlayerKey } from '../accounts/player.ts'
import type { Author, FeedbackNote } from '../feedback/note.ts'
import { nameOf, readRemark, type Remarks } from '../feedback/remarks.ts'
import type { Untrusted } from '../http/messages.ts'
import { type Ask, type Row, sql } from './neon.ts'

type Saved = Pick<FeedbackNote, 'text' | 'page' | 'ctx' | 'by'>

const COLUMNS = 'no, extract(epoch FROM at) * 1000 AS at, note, done, shot IS NOT NULL AS shot'
function itemOf({ no, at, note, done, shot }: Row): Remark {
  const { text, page, by } = JSON.parse(note!) as Saved
  return {
    no: Number(no),
    text,
    page,
    at: Math.round(Number(at)),
    done: !!done,
    reply: done ?? '',
    shot: shot === 't',
    by: nameOf(by),
  }
}

export class NeonRemarks implements Remarks {
  private readonly ask: Ask

  constructor(ask: Ask) {
    this.ask = ask
  }

  async add(remark: Untrusted<NewFeedback>, by: Author): Promise<number> {
    const { picture, ...words } = readRemark(remark)
    const note: Saved = { ...words, by }
    const shot = picture && `data:image/${picture.ext};base64,${picture.bytes.toString('base64')}`
    const [rows] = await this.ask(
      sql(
        'INSERT INTO tropa_remarks (owner, note, shot) VALUES ($1, $2, $3) RETURNING no',
        by.key,
        JSON.stringify(note),
        shot,
      ),
    )
    return Number(rows![0]!['no'])
  }

  async mine(keys: PlayerKey[]): Promise<FeedbackItem[]> {
    if (!keys.length) return []
    const [rows] = await this.ask(
      sql(
        `SELECT ${COLUMNS} FROM tropa_remarks
          WHERE owner IN (${keys.map((_, i) => `$${i + 1}`).join(',')}) ORDER BY no DESC LIMIT 100`,
        ...keys,
      ),
    )
    return rows!.map((row) => {
      const { by: _, ...item } = itemOf(row)
      return item
    })
  }

  async list(): Promise<Remark[]> {
    const [rows] = await this.ask(sql(`SELECT ${COLUMNS} FROM tropa_remarks ORDER BY no DESC LIMIT 1000`))
    return rows!.map(itemOf)
  }
  async more(no: number): Promise<RemarkMore | null> {
    const [rows] = await this.ask(sql('SELECT note, shot FROM tropa_remarks WHERE no = $1', no))
    const row = rows![0]
    return row ? { shot: row['shot'] ?? null, ctx: (JSON.parse(row['note']!) as Saved).ctx } : null
  }
  async mark(no: number, reply: string | null): Promise<boolean> {
    const [rows] = await this.ask(
      sql('UPDATE tropa_remarks SET done = $2 WHERE no = $1 RETURNING no', no, reply),
    )
    return rows!.length > 0
  }
  async edit(no: number, text: string): Promise<boolean> {
    const [rows] = await this.ask(
      sql(
        `UPDATE tropa_remarks SET note = jsonb_set(note::jsonb, '{text}', $2::jsonb)::text WHERE no = $1 RETURNING no`,
        no,
        JSON.stringify(text),
      ),
    )
    return rows!.length > 0
  }

  async reassign(from: PlayerKey, by: Author): Promise<void> {
    await this.ask(
      sql(
        `UPDATE tropa_remarks SET owner = $2, note = jsonb_set(note::jsonb, '{by}', $3::jsonb)::text WHERE owner = $1`,
        from,
        by.key,
        JSON.stringify(by),
      ),
    )
  }
}
