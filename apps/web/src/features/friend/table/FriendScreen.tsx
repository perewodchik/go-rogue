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
  TableScreen,
  useDesk,
  useIsPhone,
  useTitleCall,
} from '../../../table/index.ts'
import { FriendSession } from './FriendSession.ts'
import { GameSheet } from './GameSheet.tsx'
import { GuestCard } from './GuestCard.tsx'
import { HostCard } from './HostCard.tsx'
import { isMyTurn } from './status.ts'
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
  const isPhone = useIsPhone()
  const isLow = useStore(session.state, ({ game }) => isPhone && !!game.you && game.phase !== 'wait')
  const leave = () => {
    desk.leave()
    close(back)
  }
  return (
    <TableScreen
      desk={desk}
      district={currentDistrict(getSaved())}
      leaveLabel={t('Выйти')}
      low={isLow ? 'strip' : undefined}
      onLeave={() => close(back)}
    >
      <FriendSheet session={session} isLow={isLow} onLeave={leave} onLook={() => onLook(session.game)} />
    </TableScreen>
  )
}

interface FriendSheetProps {
  session: FriendSession
  isLow: boolean
  onLeave(): void
  onLook(): void
}
function FriendSheet({ session, ...rest }: FriendSheetProps) {
  const game = useStore(session.state, (state) => state.game)
  useTitleCall(isMyTurn(game))
  if (game.phase !== 'wait') return <GameSheet session={session} {...rest} />
  if (game.mine) return <HostCard session={session} onLeave={rest.onLeave} />
  return game.free ? <GuestCard session={session} /> : <Full />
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
