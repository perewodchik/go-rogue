import { otherColor } from '@tropa/go'
import { useI18n } from '@tropa/i18n'
import { Button } from '@tropa/ui'
import { useStore } from 'zustand'
import type { FriendSession } from './FriendSession.ts'
import { Keys } from './Keys.tsx'
import type { SessionState } from './session-state.ts'
import { isEarly, isMyTurn } from './status.ts'

interface KeyProps {
  session: FriendSession
  /** Кнопку нажали: шторку на телефоне пора закрыть. */
  onDone?(): void
}
const isAsked = ({ game: { undo, you } }: SessionState) => !!undo && undo.by === otherColor(you!)

/** Партия ждёт ответа: про мёртвые камни, возврат хода или сдачу. */
export const hasDecision = (state: SessionState): boolean =>
  !!state.game.you && (state.game.phase === 'score' || isAsked(state) || state.isResigning)

/** Кнопки по ходу партии: договориться, ответить, сходить. */
export function PlayKeys({ session }: { session: FriendSession }) {
  const isWaiting = useStore(session.state, hasDecision)
  if (isWaiting) return <Decision session={session} />
  return (
    <Keys>
      <ResignKey session={session} />
      <UndoKey session={session} />
      <PassKey session={session} />
    </Keys>
  )
}

/** Две кнопки с ответом. */
export function Decision({ session }: { session: FriendSession }) {
  const { t } = useI18n()
  const state = useStore(session.state)
  const { game, isBusy } = state
  const act = (type: Parameters<FriendSession['act']>[0]) => () => void session.act(type)
  const early = isEarly(game)
  if (game.phase === 'score')
    return (
      <Keys hasMain>
        <Button variant="primary" disabled={isBusy || game.agreed[game.you!]} onClick={act('agree')}>
          {t('Согласиться')}
        </Button>
        <Button disabled={isBusy} onClick={act('resume')}>
          {t('Играть дальше')}
        </Button>
      </Keys>
    )
  if (isAsked(state))
    return (
      <Keys hasMain>
        <Button variant="primary" disabled={isBusy} onClick={act('undo-yes')}>
          {t('Вернуть ход')}
        </Button>
        <Button disabled={isBusy} onClick={act('undo-no')}>
          {t('Не возвращать')}
        </Button>
      </Keys>
    )
  return (
    <Keys hasMain>
      {/* Под пальцем, который нажал «Сдаться», стоит «Играть дальше»: двойное нажатие партию не сдаст. */}
      <Button disabled={isBusy} onClick={() => session.askResign(false)}>
        {t('Играть дальше')}
      </Button>
      <Button variant="primary" disabled={isBusy} onClick={act(early ? 'cancel' : 'resign')}>
        {early ? t('Отменить партию') : t('Сдаться')}
      </Button>
    </Keys>
  )
}

export function PassKey({ session }: KeyProps) {
  const { t } = useI18n()
  const { game, isBusy } = useStore(session.state)
  return (
    <Button disabled={isBusy || !isMyTurn(game)} onClick={() => void session.act('pass')}>
      {t('Пас')}
    </Button>
  )
}
export function UndoKey({ session, onDone }: KeyProps) {
  const { t } = useI18n()
  const { game, isBusy } = useStore(session.state)
  const isMine = !!game.undo && game.undo.by === game.you
  const press = () => {
    onDone?.()
    void session.act(isMine ? 'undo-no' : 'undo')
  }
  return (
    <Button disabled={isBusy || (!isMine && !game.canUndo)} onClick={press}>
      {isMine ? t('Не просить') : t('Вернуть ход')}
    </Button>
  )
}
export function ResignKey({ session, onDone }: KeyProps) {
  const { t } = useI18n()
  const { game, isBusy } = useStore(session.state)
  const press = () => {
    onDone?.()
    session.askResign(true)
  }
  return (
    <Button disabled={isBusy} onClick={press}>
      {isEarly(game) ? t('Отменить') : t('Сдаться')}
    </Button>
  )
}
