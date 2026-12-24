import { useI18n } from '@tropa/i18n'
import { Button, Chips, Icon } from '@tropa/ui'
import { useEffect, useRef } from 'react'
import { useStore } from 'zustand'
import { useEscape } from '../../../nav/index.ts'
import { useOpenLook } from '../../../table/index.ts'
import { termsText } from '../game-terms.ts'
import type { FriendSession } from './FriendSession.ts'
import { Keys } from './Keys.tsx'
import { GameTally } from './Outcome.tsx'
import styles from './PhoneDrawer.module.css'
import { ResignKey, UndoKey } from './PlayKeys.tsx'
import { Talk } from './Talk.tsx'

/** Шторка справа: переписка, условия партии и кнопки, которые нужны редко. */
export function PhoneDrawer({ session, onClose }: { session: FriendSession; onClose(): void }) {
  const i18n = useI18n()
  const { t } = i18n
  const game = useStore(session.state, (state) => state.game)
  const openLook = useOpenLook()
  const drawer = useRef<HTMLDivElement>(null)
  useEffect(() => drawer.current!.focus({ preventScroll: true }), [])
  useEscape(onClose)
  const terms = termsText({ ...game, clock: game.clock?.kind ?? 'none' }, i18n)
  const watchers = game.watching ? t('Смотрят: {n}', { n: game.watching }) : ''
  const look = () => {
    onClose()
    openLook()
  }
  return (
    <>
      <div className={styles['veil']} onClick={onClose} />
      <div ref={drawer} className={styles['drawer']} role="dialog" aria-label={t('Чат')} tabIndex={-1}>
        <header>
          <h2>{t('Чат')}</h2>
          <button type="button" aria-label={t('Закрыть')} onClick={onClose}>
            <Icon name="close" />
          </button>
        </header>
        <Chips items={[...terms, watchers]} />
        <GameTally game={game} />
        <Talk session={session} />
        <Keys>
          <Button onClick={look}>{t('Вид')}</Button>
          {game.phase === 'play' && (
            <>
              <UndoKey session={session} onDone={onClose} />
              <ResignKey session={session} onDone={onClose} />
            </>
          )}
        </Keys>
      </div>
    </>
  )
}
