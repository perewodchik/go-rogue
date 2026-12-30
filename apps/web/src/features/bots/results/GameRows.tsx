import { useI18n } from '@tropa/i18n'
import { StoneDot } from '@tropa/ui'
import type { PlayedGame } from '../core/ledger.ts'
import { nameOf } from '../core/players.ts'
import { winnerOf } from '../core/score.ts'
import { PlayerFace } from '../PlayerFace.tsx'
import { resultText } from '../texts.ts'
import styles from './GameList.module.css'

interface GameRowsProps<Game> {
  games: readonly Game[]
  /** Какую партию сейчас листают. */
  opened: number | undefined
  onOpen(game: Game): void
}
/** Партии строками: лицо победителя, кто играл и чем кончилось. */
export function GameRows<Game extends PlayedGame>({ games, opened, onOpen }: GameRowsProps<Game>) {
  const { t } = useI18n()
  return (
    <ul className={styles['list']}>
      {games.map((game) => (
        <li key={game.at}>
          <button type="button" aria-pressed={game.at === opened} onClick={() => onOpen(game)}>
            <PlayerFace who={winnerOf(game)} />
            <span>
              <StoneDot color="B" /> {t(nameOf(game.black))} <StoneDot color="W" /> {t(nameOf(game.white))}
            </span>
            <small>
              {resultText(game)}, {t('{n} ход|{n} хода|{n} ходов', { n: game.count })}
            </small>
          </button>
        </li>
      ))}
    </ul>
  )
}
