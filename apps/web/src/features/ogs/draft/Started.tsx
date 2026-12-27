// Начатые партии: над всем остальным, потому что в них идут часы.
import { cx, Icon, Photo } from '@tropa/ui'
import { open } from '../../../nav/index.ts'
import { useOwnGame } from '../core/own-game.ts'
import { useMyGames } from '../lobby/quick.ts'
import styles from './Started.module.css'

const MOST = 6
export function Started() {
  const own = useOwnGame((state) => state.game)
  const games = useMyGames()
    .filter(({ id }) => id !== own?.id)
    .toSorted((a, b) => Number(b.isMyTurn) - Number(a.isMyTurn))
  const rows = [
    ...(own ? [{ id: own.id, foe: own.foe, size: '', isMine: true, state: 'Вернуться за доску' }] : []),
    ...games.map(({ id, foe, n, isMyTurn }) => ({
      id,
      foe,
      size: `${n}×${n}`,
      isMine: isMyTurn,
      state: isMyTurn ? 'Ваш ход' : 'Ходит соперник',
    })),
  ]
  if (!rows.length) return null
  return (
    <section className={styles['started']} aria-label="Начатые партии">
      {rows.slice(0, MOST).map(({ id, foe, size, isMine, state }) => (
        <button key={id} type="button" onClick={() => open({ kind: 'live', id })}>
          <Photo name={foe} />
          <span>
            <b>{foe}</b>
            <small className={cx(isMine && styles['mine'])}>
              {[state, size].filter(Boolean).join(' · ')}
            </small>
          </span>
          <Icon name="next" />
        </button>
      ))}
    </section>
  )
}
