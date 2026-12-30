// Турнир: соперники с тропы играют друг с другом, а мы смотрим и сверяем их силу с порядком тропы.
import { useI18n } from '@tropa/i18n'
import { Card, cx, Segmented } from '@tropa/ui'
import { useState } from 'react'
import { prefersCalm } from '../../platform/index.ts'
import { HowTheyThink } from './about/HowTheyThink.tsx'
import styles from './BotsScreen.module.css'
import type { Arena } from './core/arena.ts'
import { type PlayedGame, useLedger } from './core/ledger.ts'
import { SIZES } from './core/moves.ts'
import { Beats } from './results/Beats.tsx'
import { CrossTable } from './results/CrossTable.tsx'
import { GameList } from './results/GameList.tsx'
import { Ladder } from './results/Ladder.tsx'
import { OgsScore } from './results/OgsScore.tsx'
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
  game: PlayedGame
  at: number
}

function Tournament({ arena }: { arena: Arena }) {
  const { t } = useI18n()
  const [opened, setOpened] = useState<Opened | null>(null)
  const state = useArenaState(arena)
  const [size, setSize] = useState<number>(SIZES[0])
  const everywhere = useLedger((ledger) => ledger.games)
  const games = everywhere.filter((game) => game.size === size)
  const chooseSize = (size: number) => {
    setSize(size)
    setOpened(null)
  }
  const openGame = (game: PlayedGame) => {
    setOpened({ game, at: game.count })
    showStage()
  }
  return (
    <div className={styles['bots']}>
      <Header size={size} onSize={chooseSize} />
      <Card id={STAGE} className={styles['arena']} aria-label={t('Партия')}>
        <Stage scene={opened ? fromRecord(opened.game, opened.at) : fromLive(state, size)}>
          {opened ? (
            <Reel
              at={opened.at}
              count={opened.game.count}
              onTurn={(at) => setOpened({ ...opened, at })}
              onClose={() => setOpened(null)}
            />
          ) : state.status === 'idle' ? (
            <Setup arena={arena} size={size} onStart={showStage} />
          ) : (
            <LiveControls arena={arena} />
          )}
        </Stage>
      </Card>
      <Card className={styles['wide']}>
        <Beats />
      </Card>
      <Card className={styles['wide']}>
        <OgsScore key={size} size={size} opened={opened?.game.at} onOpen={openGame} />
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
        <HowTheyThink size={size} />
      </Card>
    </div>
  )
}
function Header({ size, onSize }: { size: number; onSize(size: number): void }) {
  const { t } = useI18n()
  return (
    <header className={styles['wide']}>
      <h1>{t('Турнир ботов')}</h1>
      <p>
        {t('Соперники с тропы играют друг с другом. Выберите, кто сядет за доску, и смотрите, кто сильнее.')}{' '}
        {t('У каждой доски свой счёт: на большой тот же бот играет с другой силой.')}
      </p>
      <Segmented tabs label={t('Доска')} options={BOARDS} value={size} onChange={onSize} />
    </header>
  )
}

const BOARDS = SIZES.map((size) => ({ value: size, label: `${size}×${size}` }))
const STAGE = 'bots-stage'
/** На телефоне кнопки ниже доски: возвращаемся к ней. */
const showStage = () =>
  document.getElementById(STAGE)?.scrollIntoView({ behavior: prefersCalm() ? 'auto' : 'smooth' })
