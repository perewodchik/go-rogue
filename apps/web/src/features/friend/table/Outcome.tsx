// Итог партии и реванш.
import type { Color } from '@tropa/go'
import { type Translator, useI18n } from '@tropa/i18n'
import type { GameView } from '@tropa/protocol'
import { Button } from '@tropa/ui'
import { useState } from 'react'
import { useStore } from 'zustand'
import { phraseText, resultMessage, seatName } from '../../../model/index.ts'
import { openGame } from '../../../nav/index.ts'
import { request } from '../../../platform/index.ts'
import { StageKeys, StageWords, Tally } from '../../../table/index.ts'
import { greeting } from '../who.ts'
import { scoreOf } from './BoardFollower.ts'
import type { FriendSession } from './FriendSession.ts'
import { foeOf } from './status.ts'

function titleOf({ result, you }: GameView, { t }: Translator): string {
  const { by, winner } = result!
  if (by === 'cancel') return t('Партии не было')
  if (!you) return t('Партия окончена')
  if (!winner) return t('Ничья')
  return winner === you ? t('Победа') : t('Не в этот раз')
}
function bodyOf(game: GameView, { t }: Translator): string {
  const { result, you } = game
  if (result!.by === 'cancel') return t('Партию отменили до начала.')
  // При подсчёте очки стоят в таблице, поэтому здесь только разница.
  const me: Color | null = result!.by === 'score' ? null : you
  return `${phraseText(resultMessage(result!, me, you ? seatName(foeOf(game)) : ''))}.`
}

/** Чем кончилось и из чего сложился счёт. */
export function Outcome({ game, isCalled }: { game: GameView; isCalled: boolean }) {
  const i18n = useI18n()
  const { t } = i18n
  const foe = seatName(foeOf(game))
  return (
    <StageWords
      title={titleOf(game, i18n)}
      body={isCalled ? t('{foe} зовёт сыграть ещё раз.', { foe }) : bodyOf(game, i18n)}
    >
      <GameTally game={game} />
    </StageWords>
  )
}
/** Таблица очков, если партию досчитали. */
function GameTally({ game }: { game: GameView }) {
  const { t } = useI18n()
  const { you, players, result, counting } = game
  if (result?.by !== 'score') return null
  const colors: Color[] = you === 'W' ? ['W', 'B'] : ['B', 'W']
  return (
    <Tally
      score={scoreOf(game)}
      counting={counting}
      players={colors.map((color) => ({
        color,
        name: color === you ? t('Вы') : seatName(players[color]),
      }))}
    />
  )
}

export interface EndKeysProps {
  session: FriendSession
  isCalled: boolean
  onPlay(): void
  onLeave(): void
  onLook(): void
}
export function EndKeys({ session, isCalled, onPlay, onLeave, onLook }: EndKeysProps) {
  const { t } = useI18n()
  const { game, isBusy } = useStore(session.state)
  const canRepeat = !!game.you && game.result!.by !== 'cancel' && foeOf(game)?.kind !== 'gone'
  return (
    <StageKeys>
      {game.moves.length > 1 && <Button onClick={onLook}>{t('Пролистать')}</Button>}
      {canRepeat ? (
        <Button variant="primary" disabled={isBusy} data-main onClick={onPlay}>
          {isCalled ? t('Сесть за доску') : t('Ещё раз')}
        </Button>
      ) : (
        <Button variant="primary" data-main onClick={onLeave}>
          {t('К партиям')}
        </Button>
      )}
    </StageKeys>
  )
}

/** «Ещё раз»: либо зовём сами, либо садимся за доску, которую предложил соперник. */
export function useRematch(session: FriendSession) {
  const [isAsking, setAsking] = useState(false)
  const accept = async (next: string) => {
    // Место могли занять или отменить: за столом скажут, что случилось.
    await request('POST /api/games/:id/join', greeting(), { id: next }).catch(() => {})
    openGame(next)
  }
  const propose = async () => {
    setAsking(true)
    const isSent = await session.act('again')
    const { next } = session.game
    if (isSent && next) openGame(next)
    else setAsking(false)
  }
  const play = () => {
    const { next } = session.game
    void (next && !isAsking ? accept(next) : propose())
  }
  const isCalled = useStore(session.state, ({ game }) => !!game.next && !!game.you) && !isAsking
  return { play, isCalled }
}
