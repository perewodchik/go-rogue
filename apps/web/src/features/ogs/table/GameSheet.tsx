import type { Color } from '@tropa/go'
import { useI18n } from '@tropa/i18n'
import { Button, ButtonLink, Chips } from '@tropa/ui'
import { useEffect, useState } from 'react'
import { useStore } from 'zustand'
import { rankText } from '../../../model/index.ts'
import {
  clockText,
  PairSheet,
  type PlayerPlate,
  Players,
  PlayersStatus,
  SheetEnd,
} from '../../../table/index.ts'
import { timeLeft } from '../core/clock.ts'
import { ogsNow } from '../core/link.ts'
import type { GameShot } from '../core/OgsGame.ts'
import { gameAddress } from '../core/record.ts'
import { useOgs } from '../core/session.ts'
import type { GameData } from '../core/types.ts'
import type { LiveSession } from './LiveSession.ts'
import { isAskedUndo, isEarly, isMyTurn, statusText } from './status.ts'

const HURRY = 10
const TICK = 200
/** Время по часам OGS, пока лист на экране. */
function useNow(): number {
  const [now, setNow] = useState(ogsNow)
  useEffect(() => {
    const timer = setInterval(() => setNow(ogsNow()), TICK)
    return () => clearInterval(timer)
  }, [])
  return now
}
export const plateOf = ({ players }: GameData, color: Color): PlayerPlate => {
  const { username, rank } = color === 'B' ? players.black : players.white
  return { name: username, note: rankText(rank) }
}

/** Лист, пока партия идёт. */
export function GameSheet({ session }: { session: LiveSession }) {
  const i18n = useI18n()
  const { t, num } = i18n
  const state = useStore(session.state)
  const isLinked = useOgs(({ status }) => status === 'on')
  const now = useNow()
  const shot = state.shot!
  const { data, me, phase, turn, clock } = shot
  const plate = (color: Color): PlayerPlate => {
    const left = timeLeft(clock, color, now)
    return {
      ...plateOf(data, color),
      time: left ? clockText(left.seconds) : '',
      extra: left?.note,
      low: !!left?.isRunning && left.seconds < HURRY,
    }
  }
  const { width, height, komi, handicap = 0, ranked } = data
  return (
    <PairSheet>
      <Players
        plates={{ B: plate('B'), W: plate('W') }}
        bottom={me ?? 'B'}
        active={phase === 'play' ? turn : null}
      >
        <PlayersStatus>{statusText(shot, state, isLinked, i18n)}</PlayersStatus>
      </Players>
      <Chips
        items={[
          `${width}×${height}`,
          t('Коми {k}', { k: num(Number(komi)) }),
          handicap > 1 ? t('Фора {n} камень|Фора {n} камня|Фора {n} камней', { n: handicap }) : '',
          ranked ? t('В рейтинг') : t('Без рейтинга'),
          me && phase === 'play' ? t('Подсказок нет ни у кого') : '',
        ]}
      />
      {me ? (
        <GameKeys session={session} shot={shot} />
      ) : (
        <SheetEnd>
          <ButtonLink href={gameAddress(session.id)} target="_blank" rel="noopener">
            {t('Открыть на OGS')}
          </ButtonLink>
        </SheetEnd>
      )}
    </PairSheet>
  )
}

function GameKeys({ session, shot }: { session: LiveSession; shot: GameShot }) {
  const { t } = useI18n()
  const { isSent, isResigning } = useStore(session.state)
  const early = isEarly(shot)
  const mine = isMyTurn(shot)
  if (shot.phase === 'stone removal')
    return (
      <SheetEnd row>
        <Button onClick={() => session.resume()}>{t('Играть дальше')}</Button>
        <Button variant="primary" data-main onClick={() => session.agree()}>
          {t('Согласиться')}
        </Button>
      </SheetEnd>
    )
  if (isAskedUndo(shot))
    return (
      <SheetEnd row>
        <Button onClick={() => session.refuseUndo()}>{t('Играем дальше')}</Button>
        <Button variant="primary" data-main onClick={() => session.giveUndo()}>
          {t('Вернуть ход')}
        </Button>
      </SheetEnd>
    )
  if (isResigning)
    return (
      <SheetEnd row>
        <Button onClick={() => session.askResign(false)}>{t('Играть дальше')}</Button>
        <Button variant="primary" data-main onClick={() => session.resign()}>
          {early ? t('Отменить') : t('Сдаться')}
        </Button>
      </SheetEnd>
    )
  return (
    <SheetEnd row>
      <Button disabled={!mine || isSent} onClick={() => session.pass()}>
        {t('Пас')}
      </Button>
      <Button disabled={!shot.moves.length || mine} onClick={() => session.askUndo()}>
        {t('Вернуть ход')}
      </Button>
      <Button onClick={() => session.askResign(true)}>{early ? t('Отменить партию') : t('Сдаться')}</Button>
    </SheetEnd>
  )
}
