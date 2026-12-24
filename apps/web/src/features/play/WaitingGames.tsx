import { people, type PersonId } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { cx, Icon, Portrait } from '@tropa/ui'
import { faceOf, openGames, saveOpenGame, useSaved } from '../../model/index.ts'
import { open } from '../../nav/index.ts'
import styles from './WaitingGames.module.css'

/** Партии, которые оставили на середине, последние сверху. */
export function WaitingGames() {
  const { t } = useI18n()
  const games = openGames(useSaved()).toReversed()
  if (!games.length) return null
  return (
    <div className={cx(styles['waiting'], games.length > 2 && styles['many'])}>
      {games.map(({ D, log }) => {
        const rival = D.foe as PersonId
        const n = Number(D['n'] ?? 9)
        return (
          <div key={D.id}>
            <button
              type="button"
              className={styles['resume']}
              onClick={() => open({ kind: 'resume', game: D.id })}
            >
              <Portrait {...faceOf(rival)} />
              <span>
                <b>{t('{foe} ждёт за доской', { foe: t(people[rival].name) })}</b>
                {t('{size}, ход {k}. Продолжить', { size: `${n}×${n}`, k: log.length + 1 })}
              </span>
              <Icon name="next" />
            </button>
            <button
              type="button"
              className={styles['drop']}
              aria-label={t('Убрать незаконченную партию')}
              title={t('Убрать незаконченную партию')}
              onClick={() => saveOpenGame(D.id, null)}
            >
              <Icon name="close" />
            </button>
          </div>
        )
      })}
    </div>
  )
}
