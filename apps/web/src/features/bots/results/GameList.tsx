import { people } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { Portrait, StoneDot } from '@tropa/ui'
import { faceOf } from '../../../model/index.ts'
import type { BotGame } from '../core/ledger.ts'
import { winnerOf } from '../core/score.ts'
import { resultText } from '../texts.ts'
import styles from './GameList.module.css'

const SHOWN = 30

interface GameListProps {
  games: readonly BotGame[]
  /** Какую партию сейчас листают. */
  opened: number | undefined
  onOpen(game: BotGame): void
}
/** Последние партии, новые сверху. Нажали, и партия встаёт на доску. */
export function GameList({ games, opened, onOpen }: GameListProps) {
  const { t } = useI18n()
  const latest = games.slice(-SHOWN).reverse()
  return (
    <>
      <h2>{t('Последние партии')}</h2>
      <p className={styles['note']}>
        {games.length
          ? t('Всего сыграно: {n} партия|Всего сыграно: {n} партии|Всего сыграно: {n} партий', {
              n: games.length,
            })
          : t('Здесь появятся сыгранные партии. Любую можно пролистать по ходам.')}
      </p>
      <ul className={styles['list']}>
        {latest.map((game) => (
          <li key={game.at}>
            <button type="button" aria-pressed={game.at === opened} onClick={() => onOpen(game)}>
              <Portrait {...faceOf(winnerOf(game))} />
              <span>
                <StoneDot color="B" /> {t(people[game.black].name)} <StoneDot color="W" />{' '}
                {t(people[game.white].name)}
              </span>
              <small>
                {resultText(game)}, {t('{n} ход|{n} хода|{n} ходов', { n: game.count })}
              </small>
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}
