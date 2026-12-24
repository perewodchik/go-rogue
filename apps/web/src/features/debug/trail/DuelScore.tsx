import { type DuelRecord, duelRecord, setDuelRecord, useSaved } from '../../../model/index.ts'
import { apply } from '../redraw.ts'
import styles from './StopRow.module.css'

const FIELDS = [
  ['w', 'побед'],
  ['l', 'поражений'],
  ['h', 'фора'],
  ['s', 'подряд'],
] as const satisfies [keyof DuelRecord, string][]

/** Счёт с соперником на этом шаге. От него зависят подпись босса и фора в следующей партии. */
export function DuelScore({ id }: { id: string }) {
  const record = duelRecord(useSaved(), id)
  return (
    <div className={styles['score']}>
      {FIELDS.map(([field, title]) => (
        <label key={field}>
          {title}{' '}
          <input
            type="number"
            min={field === 's' ? -9 : 0}
            value={record[field] ?? 0}
            onChange={({ target }) =>
              apply(() => setDuelRecord(id, { ...record, [field]: Number(target.value) }))
            }
          />
        </label>
      ))}
    </div>
  )
}
