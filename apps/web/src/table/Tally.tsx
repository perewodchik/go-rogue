import type { Color, Score } from '@tropa/go'
import { useI18n } from '@tropa/i18n'
import { StoneDot } from '@tropa/ui'
import styles from './Tally.module.css'

/** Из чего сложился счёт. */
export function Tally({ score, players }: { score: Score; players: { color: Color; name: string }[] }) {
  const { t, num } = useI18n()
  return (
    <table className={styles['tally']}>
      <thead>
        <tr>
          <td />
          <th>{t('Территория')}</th>
          <th>{t('Камни')}</th>
          <th>{t('Коми')}</th>
          <th>{t('Всего')}</th>
        </tr>
      </thead>
      <tbody>
        {players.map(({ color, name }) => (
          <tr key={color}>
            <th>
              <StoneDot color={color} className={styles['stone']} />
              {name}
            </th>
            <td>{score[color].land}</td>
            <td>{score[color].st}</td>
            <td>{num(score[color].komi)}</td>
            <td>{num(score[color].all)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
