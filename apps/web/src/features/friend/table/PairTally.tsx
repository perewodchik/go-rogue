import { type Color, type Counting, otherColor, type Score } from '@tropa/go'
import { useI18n } from '@tropa/i18n'
import { cx } from '@tropa/ui'
import styles from './PairTally.module.css'

interface PairTallyProps {
  score: Score
  counting: Counting
  /** Чей столбец первый. */
  first: Color
  nameOf(color: Color): string
  className?: string
}
/** Из чего сложился счёт: игроки в столбцах, чтобы таблица стояла рядом с разговором. */
export function PairTally({ score, counting, first, nameOf, className }: PairTallyProps) {
  const { t, num } = useI18n()
  const colors = [first, otherColor(first)]
  const rows = [
    ['land', t('Территория')],
    ['st', counting === 'territory' ? t('Пленники') : t('Камни на доске')],
    ['komi', t('Коми')],
    ['all', t('Всего')],
  ] as const
  return (
    <div className={className}>
      <table className={styles['tally']}>
        <thead>
          <tr>
            <th />
            {colors.map((color) => (
              <th key={color}>{nameOf(color)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([part, name]) => (
            <tr key={part} className={cx(part === 'all' && styles['all'])}>
              <th>{name}</th>
              {colors.map((color) => (
                <td key={color}>{num(score[color][part])}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
