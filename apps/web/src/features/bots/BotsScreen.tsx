// Турнир: соперники с тропы играют друг с другом, а мы смотрим и сверяем их силу с порядком тропы.
import { useI18n } from '@tropa/i18n'
import { Card, cx } from '@tropa/ui'
import { useState } from 'react'
import { prefersCalm } from '../../platform/index.ts'
import { HowTheyThink } from './about/HowTheyThink.tsx'
import styles from './BotsScreen.module.css'
import type { Arena } from './core/arena.ts'
import { type BotGame, useLedger } from './core/ledger.ts'
import { CrossTable } from './results/CrossTable.tsx'
import { GameList } from './results/GameList.tsx'
import { Ladder } from './results/Ladder.tsx'
import { Reset } from './results/Reset.tsx'
import { LiveControls } from './stage/LiveControls.tsx'
import { Reel } from './stage/Reel.tsx'
import { Setup } from './stage/Setup.tsx'
import { fromLive, fromRecord, Stage } from './stage/Stage.tsx'
import { useArena, useArenaState } from './use-arena.ts'

export function BotsScreen() {
  const arena = useArena()
  return arena && <Tournament arena={arena} />
}

/** Партия из списка, которую листают, и сколько её ходов на доске. */
interface Opened {
  game: BotGame
  at: number
}

function Tournament({ arena }: { arena: Arena }) {
  const { t } = useI18n()
  const [opened, setOpened] = useState<Opened | null>(null)
  const state = useArenaState(arena)
  const games = useLedger((ledger) => ledger.games)
  const openGame = (game: BotGame) => {
    setOpened({ game, at: game.count })
    showStage()
  }
  return (
    <div className={styles['bots']}>
      <header className={styles['wide']}>
        <h1>{t('Турнир ботов')}</h1>
        <p>
          {t(
            'Соперники с тропы играют друг с другом. Выберите, кто сядет за доску, и смотрите, кто сильнее.',
          )}
        </p>
      </header>
      <Card id={STAGE} className={styles['arena']} aria-label={t('Партия')}>
        <Stage scene={opened ? fromRecord(opened.game, opened.at) : fromLive(state)}>
          {opened ? (
            <Reel
              at={opened.at}
              count={opened.game.count}
              onTurn={(at) => setOpened({ ...opened, at })}
              onClose={() => setOpened(null)}
            />
          ) : state.status === 'idle' ? (
            <Setup arena={arena} onStart={showStage} />
          ) : (
            <LiveControls arena={arena} />
          )}
        </Stage>
      </Card>
      {games.length > 0 && (
        <Card>
          <Ladder games={games} />
        </Card>
      )}
      <Card className={cx(!games.length && styles['wide'])}>
        <GameList games={games} opened={opened?.game.at} onOpen={openGame} />
      </Card>
      {games.length > 0 && (
        <Card className={styles['wide']}>
          <CrossTable games={games} />
          <Reset onReset={() => setOpened(null)} arena={arena} />
        </Card>
      )}
      <Card className={styles['wide']}>
        <HowTheyThink />
      </Card>
    </div>
  )
}
const STAGE = 'bots-stage'
/** На телефоне кнопки ниже доски: возвращаемся к ней. */
const showStage = () =>
  document.getElementById(STAGE)?.scrollIntoView({ behavior: prefersCalm() ? 'auto' : 'smooth' })
