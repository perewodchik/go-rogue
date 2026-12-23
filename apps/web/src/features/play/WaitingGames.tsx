import { people, type PersonId } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { Portrait } from '@tropa/ui'
import { faceOf, getSaved, openGames } from '../../model/index.ts'
import { open } from '../../nav/index.ts'
import styles from './WaitingGames.module.css'

/** Партии, которые оставили на середине. */
export function WaitingGames() {
  const { t } = useI18n()
  const games = openGames(getSaved())
  if (!games.length) return null
  return (
    <div className={styles['waiting']}>
      {games.map(({ D, log }) => {
        const rival = D.foe as PersonId
        const n = Number(D['n'] ?? 9)
        return (
          <button key={D.id} type="button" onClick={() => open({ kind: 'resume', game: D.id })}>
            <Portrait {...faceOf(rival)} />
            <span>
              <b>{t('{foe} ждёт за доской', { foe: t(people[rival].name) })}</b>
              {t('{size}, ход {k}. Продолжить', { size: `${n}×${n}`, k: log.length + 1 })}
            </span>
          </button>
        )
      })}
    </div>
  )
}
