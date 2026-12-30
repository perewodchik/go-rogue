import { useI18n } from '@tropa/i18n'
import type { BotGame } from '../core/ledger.ts'
import styles from './GameList.module.css'
import { GameRows } from './GameRows.tsx'

const SHOWN = 30

interface GameListProps {
  games: readonly BotGame[]
  opened: number | undefined
  onOpen(game: BotGame): void
}
/** Последние партии, новые сверху. Нажали, и партия встаёт на доску. */
export function GameList({ games, opened, onOpen }: GameListProps) {
  const { t } = useI18n()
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
      <GameRows games={games.slice(-SHOWN).reverse()} opened={opened} onOpen={onOpen} />
    </>
  )
}
