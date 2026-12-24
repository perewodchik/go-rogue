import { otherColor } from '@tropa/go'
import { type Translator, useI18n } from '@tropa/i18n'
import type { GameBrief } from '@tropa/protocol'
import { cx } from '@tropa/ui'
import { seatName } from '../../../model/index.ts'
import { openGame } from '../../../nav/index.ts'
import { Face } from '../Face.tsx'
import styles from './MyGames.module.css'

function stateOf({ phase, mine, turn, you }: GameBrief, { t }: Translator): string {
  if (phase === 'wait') return mine ? t('Ждёт соперника') : t('Зовёт сыграть ещё раз')
  if (phase === 'score') return t('Считаете очки')
  return turn === you ? t('Ваш ход') : t('Ходит соперник')
}

/** Начатые партии. */
export function MyGames({ games }: { games: GameBrief[] }) {
  const { t } = useI18n()
  if (!games.length) return null
  return (
    <section className={styles['list']}>
      <h2>{t('Ваши партии')}</h2>
      <div>
        {games.map((game) => (
          <Row key={game.id} game={game} />
        ))}
      </div>
    </section>
  )
}

function Row({ game }: { game: GameBrief }) {
  const i18n = useI18n()
  const { t } = i18n
  const { id, n, len, phase, mine, host, players, turn, you } = game
  const isWaiting = phase === 'wait'
  const foe = isWaiting ? (mine ? null : host) : players[otherColor(you!)]
  const isCalling = isWaiting ? !mine : phase === 'play' && turn === you
  const size = `${n}×${n}`
  return (
    <button
      type="button"
      className={cx(styles['row'], isCalling && styles['calling'])}
      onClick={() => openGame(id)}
    >
      <Face face={foe?.face} />
      <span>
        <b>{foe ? seatName(foe) : t('Приглашение')}</b>
        <small>{isWaiting ? size : t('{size}, ход {k}', { size, k: len + 1 })}</small>
      </span>
      <em>{stateOf(game, i18n)}</em>
    </button>
  )
}
