// Стол для двоих: приглашение, партия, подсчёт и итог.
import { useI18n } from '@tropa/i18n'
import type { GameView } from '@tropa/protocol'
import { useState } from 'react'
import { useStore } from 'zustand'
import { currentDistrict, getSaved } from '../../../model/index.ts'
import { close, type Route } from '../../../nav/index.ts'
import {
  type Desk,
  PairSheet,
  SheetText,
  Stage,
  TableScreen,
  useDesk,
  useTitleCall,
} from '../../../table/index.ts'
import { FriendSession } from './FriendSession.ts'
import { GuestCard } from './GuestCard.tsx'
import { HostCard } from './HostCard.tsx'
import { useRematch } from './Outcome.tsx'
import { isMyTurn } from './status.ts'
import { useStageGame } from './use-stage-game.tsx'
import styles from './FriendSheet.module.css'

export interface FriendScreenProps {
  game: GameView
  back: Route
  /** Пролистать законченную партию. */
  onLook(game: GameView): void
}
export function FriendScreen({ game, ...rest }: FriendScreenProps) {
  const [session, setSession] = useState<FriendSession | null>(null)
  const desk = useDesk((opened) => {
    setSession(new FriendSession(opened, game))
    return Promise.resolve()
  })
  return desk && session && <FriendTable desk={desk} session={session} {...rest} />
}

interface FriendTableProps extends Omit<FriendScreenProps, 'game'> {
  desk: Desk
  session: FriendSession
}
function FriendTable({ desk, session, back, onLook }: FriendTableProps) {
  const { t } = useI18n()
  const game = useStore(session.state, (state) => state.game)
  useTitleCall(isMyTurn(game))
  const leave = () => {
    desk.leave()
    close(back)
  }
  if (game.phase !== 'wait')
    return <FriendGame {...{ desk, session, leave }} onLook={() => onLook(session.game)} />
  return (
    <TableScreen
      desk={desk}
      district={currentDistrict(getSaved())}
      leaveLabel={t('Выйти')}
      onLeave={() => close(back)}
    >
      {game.mine ? (
        <HostCard session={session} onLeave={leave} />
      ) : game.free ? (
        <GuestCard session={session} />
      ) : (
        <Full />
      )}
    </TableScreen>
  )
}

interface FriendGameProps {
  desk: Desk
  session: FriendSession
  leave(): void
  onLook(): void
}
function FriendGame({ desk, session, leave, onLook }: FriendGameProps) {
  const { play, isCalled } = useRematch(session)
  const game = useStageGame({ session, isCalled, onPlay: play, onLeave: leave, onLook })
  return <Stage desk={desk} district={currentDistrict(getSaved())} game={game} isOnline onLeave={leave} />
}

/** Приглашение не нам. */
function Full() {
  const { t } = useI18n()
  return (
    <PairSheet tall>
      <div />
      <div className={styles['inside']}>
        <SheetText>
          <h2>{t('Место занято')}</h2>
          <p>{t('Эта партия для другого игрока. Когда она начнётся, доска появится здесь.')}</p>
        </SheetText>
      </div>
    </PairSheet>
  )
}
