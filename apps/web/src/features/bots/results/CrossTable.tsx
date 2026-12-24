import { people, type PersonId } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { Portrait } from '@tropa/ui'
import type { CSSProperties } from 'react'
import { faceOf } from '../../../model/index.ts'
import { bots } from '../core/bots.ts'
import type { BotGame } from '../core/ledger.ts'
import { duel } from '../core/score.ts'
import styles from './CrossTable.module.css'

/** Каждый с каждым. Порядок строго по тропе: если гипотеза верна, под чертой зелено, над чертой красно. */
export function CrossTable({ games }: { games: readonly BotGame[] }) {
  const { t } = useI18n()
  return (
    <>
      <h2>{t('Каждый с каждым')}</h2>
      <p className={styles['note']}>
        {t('В клетке победы того, кто слева, и сколько партий сыграно. Порядок как на тропе.')}{' '}
        {t('Чем зеленее клетка, тем чаще он выигрывал, чем краснее, тем чаще проигрывал.')}
      </p>
      <div className={styles['scroll']} tabIndex={0} role="group" aria-label={t('Каждый с каждым')}>
        <table>
          <thead>
            <tr>
              <td />
              {bots.map((id) => (
                <th key={id} scope="col">
                  <Portrait {...faceOf(id)} />
                  <span>{t(people[id].name)}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {bots.map((one) => (
              <tr key={one}>
                <th scope="row">{t(people[one].name)}</th>
                {bots.map((two) => (
                  <Cell key={two} one={one} two={two} games={games} />
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}

function Cell({ one, two, games }: { one: PersonId; two: PersonId; games: readonly BotGame[] }) {
  if (one === two) return <td className={styles['self']} />
  const { wins, games: all } = duel(games, one, two)
  if (!all) return <td className={styles['none']}>·</td>
  const share = wins / all
  const look = {
    '--tint': share < 0.5 ? 'var(--bad)' : 'var(--ok)',
    '--much': `${Math.round(Math.abs(share - 0.5) * 90)}%`,
  } as CSSProperties
  return (
    <td style={look}>
      {wins}/{all}
    </td>
  )
}
