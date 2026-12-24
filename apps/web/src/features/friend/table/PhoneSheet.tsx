// Партия на узком телефоне: доска внизу, над ней игроки и «Пас», остальное в шторке справа.
import { useI18n } from '@tropa/i18n'
import { Icon } from '@tropa/ui'
import { useRef, useState } from 'react'
import { useStore } from 'zustand'
import { PlayersStatus, Sheet } from '../../../table/index.ts'
import { EndKeys, type EndKeysProps, Outcome } from './Outcome.tsx'
import { PhoneDrawer } from './PhoneDrawer.tsx'
import styles from './PhoneSheet.module.css'
import { Plates } from './Plates.tsx'
import { Decision, hasDecision, PassKey } from './PlayKeys.tsx'
import { statusText } from './status.ts'
import { useLetters } from './use-letters.ts'

export function PhoneSheet(ends: EndKeysProps) {
  const { session, isCalled } = ends
  const i18n = useI18n()
  const { t } = i18n
  const state = useStore(session.state)
  const [isOpen, setOpen] = useState(false)
  const opener = useRef<HTMLButtonElement>(null)
  const { game, drift } = state
  const letters = useLetters(game, isOpen)
  const isOver = game.phase === 'end'
  const close = () => {
    setOpen(false)
    opener.current?.focus({ preventScroll: true })
  }
  return (
    <>
      <Sheet className={styles['strip']}>
        <Plates game={game} drift={drift} />
        {isOver ? (
          <Outcome game={game} isCalled={isCalled} isShort />
        ) : (
          <div className={styles['turn']}>
            <PlayersStatus role="status">{statusText(state, i18n)}</PlayersStatus>
            {game.phase === 'play' && game.you && <PassKey session={session} />}
          </div>
        )}
      </Sheet>
      {(isOver || hasDecision(state)) && (
        <div className={styles['keys']}>
          {isOver ? <EndKeys {...ends} /> : <Decision session={session} />}
        </div>
      )}
      {game.you && (
        <button
          ref={opener}
          type="button"
          className={styles['opener']}
          aria-expanded={isOpen}
          onClick={() => setOpen(true)}
        >
          <Icon name="talk" />
          {t('Чат')}
          {letters.unread > 0 && (
            <b aria-label={t('Новых сообщений: {n}', { n: letters.unread })}>{letters.unread}</b>
          )}
        </button>
      )}
      {letters.fresh && !isOpen && (
        <button type="button" className={styles['letter']} role="alert" onClick={() => setOpen(true)}>
          <b>{letters.fresh.from}</b>
          <span>{letters.fresh.text}</span>
        </button>
      )}
      {isOpen && <PhoneDrawer session={session} onClose={close} />}
    </>
  )
}
