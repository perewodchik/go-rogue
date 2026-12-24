// Стол для двоих: приглашение, партия, подсчёт и итог.
import { useI18n } from '@tropa/i18n'
import type { GameView } from '@tropa/protocol'
import { useEffect, useState } from 'react'
import { useStore } from 'zustand'
import { currentDistrict, getSaved } from '../../../model/index.ts'
import { close, type Route } from '../../../nav/index.ts'
import { PairSheet, SheetText, TableScreen, useDesk } from '../../../table/index.ts'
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
export function FriendScreen({ game, back, onLook }: FriendScreenProps) {
  const { t } = useI18n()
  const [session, setSession] = useState<FriendSession | null>(null)
  const desk = useDesk((opened) => {
    setSession(new FriendSession(opened, game))
    return Promise.resolve()
  })
  if (!desk || !session) return null
  const leave = () => {
    desk.leave()
    close(back)
  }
  return (
    <TableScreen
      desk={desk}
      district={currentDistrict(getSaved())}
      leaveLabel={t('Выйти')}
      onLeave={() => close(back)}
    >
      <FriendSheet session={session} onLeave={leave} onLook={() => onLook(session.game)} />
    </TableScreen>
  )
}

interface FriendSheetProps {
  session: FriendSession
  onLeave(): void
  onLook(): void
}
function FriendSheet({ session, onLeave, onLook }: FriendSheetProps) {
  const game = useStore(session.state, (state) => state.game)
  useTitleCall(isMyTurn(game))
  if (game.phase !== 'wait') return <GameSheet session={session} onLeave={onLeave} onLook={onLook} />
  if (game.mine) return <HostCard session={session} onLeave={onLeave} />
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

/** Вкладка в стороне, а ход наш: зовём заголовком страницы. */
function useTitleCall(isCalling: boolean): void {
  const { t } = useI18n()
  useEffect(() => {
    if (!isCalling) return
    const title = document.title
    const show = () => {
      document.title = document.hidden ? `● ${t('Ваш ход')}` : title
    }
    show()
    document.addEventListener('visibilitychange', show)
    return () => {
      document.removeEventListener('visibilitychange', show)
      document.title = title
    }
  }, [isCalling, t])
}
