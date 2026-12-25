import type { Color, Score } from '@tropa/go'
import { useI18n } from '@tropa/i18n'
import { StoneDot } from '@tropa/ui'
import styles from './Tally.module.css'

/** Из чего сложился счёт. */
export function Tally({ score, players }: { score: Score; players: { color: Color; name: string }[] }) {
  const { t } = useI18n()
  return (
    <SumTable
      head={[t('Территория'), t('Камни'), t('Коми'), t('Всего')]}
      rows={players.map(({ color, name }) => {
        const { land, st, komi, all } = score[color]
        return { color, name, cells: [land, st, komi, all] }
      })}
    />
  )
}

interface SumTableProps {
  /** false: столбца нет. */
  head: readonly (string | false)[]
  /** null: это число пока не говорим. */
  rows: readonly { color: Color; name: string; cells: readonly (number | null | false)[] }[]
}

/** Слагаемые и итог обеих сторон. */
export function SumTable({ head, rows }: SumTableProps) {
  const { num } = useI18n()
  return (
    <table className={styles['tally']}>
      <thead>
        <tr>
          <td />
          {head.map((title) => title && <th key={title}>{title}</th>)}
        </tr>
      </thead>
      <tbody>
        {rows.map(({ color, name, cells }) => (
          <tr key={color}>
            <th>
              <StoneDot color={color} className={styles['stone']} />
              {name}
            </th>
            {cells.map((cell, i) => cell !== false && <td key={i}>{cell === null ? '?' : num(cell)}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
