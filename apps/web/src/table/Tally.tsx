import type { Color, Counting, Score } from '@tropa/go'
import { useI18n } from '@tropa/i18n'
import { cx, StoneDot } from '@tropa/ui'
import type { ReactNode } from 'react'
import styles from './Tally.module.css'

interface TallyProps {
  score: Score
  counting?: Counting
  /** Слева и справа. face: лицо вместо большого камня. */
  players: { color: Color; name: string; face?: ReactNode }[]
}
/** Табло: игроки друг против друга, между ними из чего сложился счёт. */
export function Tally({ score, counting = 'area', players }: TallyProps) {
  const { t, num } = useI18n()
  const best = Math.max(score.B.all, score.W.all)
  const head = [t('Территория'), counting === 'area' ? t('Камни') : t('Пленники'), t('Коми'), t('Всего')]
  // Роли названы явно: вид сеткой отбирает их у таблицы.
  return (
    <table role="table" className={styles['duel']}>
      <thead role="rowgroup">
        <tr role="row">
          {head.map((title) => (
            <th key={title} role="columnheader">
              {title}
            </th>
          ))}
        </tr>
      </thead>
      <tbody role="rowgroup">
        {players.map(({ color, name, face }) => {
          const { land, st, komi, all } = score[color]
          return (
            <tr key={color} role="row" className={cx(all < best && styles['behind'])}>
              <th role="rowheader">
                <span className={cx(styles['who'], !!face && styles['hasFace'])}>
                  {face}
                  <StoneDot color={color} />
                </span>
                <span>{name}</span>
              </th>
              {[land, st, komi, all].map((cell, i) => (
                <td key={i} role="cell">
                  {num(cell)}
                </td>
              ))}
            </tr>
          )
        })}
      </tbody>
    </table>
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
