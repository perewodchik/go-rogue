// Замечания в облаке: диска там нет, поэтому они лежат рядом с журналом в Postgres.
import type { FeedbackItem, NewFeedback } from '@tropa/protocol'
import type { PlayerKey } from '../accounts/player.ts'
import type { Author, FeedbackNote } from '../feedback/note.ts'
import { readRemark, type Remarks } from '../feedback/remarks.ts'
import type { Untrusted } from '../http/messages.ts'
import { type Ask, sql } from './neon.ts'

type Saved = Pick<FeedbackNote, 'text' | 'page' | 'ctx' | 'by'>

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
        `SELECT no, extract(epoch FROM at) * 1000 AS at, note, done, shot IS NOT NULL AS shot FROM tropa_remarks
          WHERE owner IN (${keys.map((_, i) => `$${i + 1}`).join(',')}) ORDER BY no DESC LIMIT 100`,
        ...keys,
      ),
    )
    return rows!.map(({ no, at, note, done, shot }) => {
      const { text, page } = JSON.parse(note!) as Saved
      return {
        no: Number(no),
        text,
        page,
        at: Math.round(Number(at)),
        done: !!done,
        reply: done ?? '',
        shot: shot === 't',
      }
    })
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
