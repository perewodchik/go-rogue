import { useI18n } from '@tropa/i18n'
import { Chips } from '@tropa/ui'
import { useStore } from 'zustand'
import { PairSheet, PlayersStatus } from '../../../table/index.ts'
import { termsText } from '../game-terms.ts'
import type { FriendSession } from './FriendSession.ts'
import styles from './FriendSheet.module.css'
import { EndKeys, Outcome, useRematch } from './Outcome.tsx'
import { PhoneSheet } from './PhoneSheet.tsx'
import { Plates } from './Plates.tsx'
import { PlayKeys } from './PlayKeys.tsx'
import { statusText } from './status.ts'
import { Talk } from './Talk.tsx'

interface GameSheetProps {
  session: FriendSession
  /** Доска внизу телефона. */
  isLow: boolean
  onLeave(): void
  onLook(): void
}
/** Лист партии от первого хода до итога. Он один, чтобы набранная реплика пережила конец партии. */
export function GameSheet({ session, isLow, onLeave, onLook }: GameSheetProps) {
  const i18n = useI18n()
  const state = useStore(session.state)
  const { play, isCalled } = useRematch(session)
  const ends = { session, isCalled, onPlay: play, onLeave, onLook }
  const { game, drift } = state
  const { watching, clock, you, phase } = game
  const isOver = phase === 'end'
  const terms = termsText({ ...game, clock: clock?.kind ?? 'none' }, i18n)
  const watchers = watching ? i18n.t('Смотрят: {n}', { n: watching }) : ''
  if (isLow) return <PhoneSheet {...ends} />
  return (
    <PairSheet tall className={isOver ? styles['over'] : styles['play']}>
      <Plates game={game} drift={drift} className={styles['plates']}>
        {!isOver && (
          <PlayersStatus className={styles['status']} role="status">
            {statusText(state, i18n)}
          </PlayersStatus>
        )}
      </Plates>
      {isOver && <Outcome game={game} isCalled={isCalled} />}
      {!isOver && <Chips className={styles['terms']} items={[...terms, watchers]} />}
      {you && <Talk session={session} className={styles['talk']} />}
      {(you || isOver) && (
        <div className={styles['foot']}>
          {isOver ? <EndKeys {...ends} /> : <PlayKeys session={session} />}
        </div>
      )}
    </PairSheet>
  )
}
