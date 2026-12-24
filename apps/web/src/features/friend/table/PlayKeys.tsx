import { otherColor } from '@tropa/go'
import { useI18n } from '@tropa/i18n'
import { Button } from '@tropa/ui'
import { useStore } from 'zustand'
import type { FriendSession } from './FriendSession.ts'
import { Keys } from './Keys.tsx'
import { isEarly, isMyTurn } from './status.ts'

/** Кнопки по ходу партии: договориться, ответить, сходить. */
export function PlayKeys({ session }: { session: FriendSession }) {
  const { t } = useI18n()
  const { game, isBusy, isResigning } = useStore(session.state)
  const { phase, you, undo, agreed, canUndo } = game
  const act = (type: Parameters<FriendSession['act']>[0]) => () => void session.act(type)
  const early = isEarly(game)
  if (phase === 'score')
    return (
      <Keys hasMain>
        <Button variant="primary" disabled={isBusy || agreed[you!]} onClick={act('agree')}>
          {t('Согласиться')}
        </Button>
        <Button disabled={isBusy} onClick={act('resume')}>
          {t('Играть дальше')}
        </Button>
      </Keys>
    )
  if (undo?.by === otherColor(you!))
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
  if (isResigning)
    return (
      <Keys hasMain>
        <Button variant="primary" disabled={isBusy} onClick={act(early ? 'cancel' : 'resign')}>
          {early ? t('Отменить партию') : t('Сдаться')}
        </Button>
        <Button disabled={isBusy} onClick={() => session.askResign(false)}>
          {t('Играть дальше')}
        </Button>
      </Keys>
    )
  return (
    <Keys>
      <Button disabled={isBusy || !isMyTurn(game)} onClick={act('pass')}>
        {t('Пас')}
      </Button>
      {undo ? (
        <Button disabled={isBusy} onClick={act('undo-no')}>
          {t('Не просить')}
        </Button>
      ) : (
        <Button disabled={isBusy || !canUndo} onClick={act('undo')}>
          {t('Вернуть ход')}
        </Button>
      )}
      <Button disabled={isBusy} onClick={() => session.askResign(true)}>
        {early ? t('Отменить') : t('Сдаться')}
      </Button>
    </Keys>
  )
}
