import type { Color } from '@tropa/go'
import { useI18n } from '@tropa/i18n'
import type { FoxGame } from '@tropa/protocol'
import { Button, Chips } from '@tropa/ui'
import { useEffect, useState } from 'react'
import { useStore } from 'zustand'
import {
  clockText,
  PairSheet,
  type PlayerPlate,
  Players,
  PlayersStatus,
  SheetEnd,
} from '../../../table/index.ts'
import { timeLeft } from '../core/clock.ts'
import { useFox } from '../core/session.ts'
import { gradeText } from '../core/words.ts'
import type { FoxTable } from './FoxTable.ts'
import { canAsk, isEarly, isMyTurn, statusText } from './status.ts'

const HURRY = 10
const TICK = 200
/** Время по часам сервера, пока лист на экране. */
function useNow(): number {
  const drift = useFox((state) => state.drift)
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), TICK)
    return () => clearInterval(timer)
  }, [])
  return now + drift
}
export const plateOf = ({ players }: FoxGame, color: Color): PlayerPlate => {
  const { name, grade } = players[color]
  return { name, note: gradeText(grade) }
}

/** Лист, пока партия идёт. */
export function GameSheet({ table }: { table: FoxTable }) {
  const i18n = useI18n()
  const { t, num } = i18n
  const state = useStore(table.state)
  const own = useFox(({ isLinked }) => isLinked)
  const fox = useFox(({ view }) => view?.status === 'on')
  const now = useNow()
  const game = state.game!
  const { n, komi, handicap, me, turn, count, valid } = game
  const plate = (color: Color): PlayerPlate => {
    const { seconds, note, isRunning } = timeLeft(game.clock, color, now)
    if (count?.points) return { ...plateOf(game, color), time: num(count.points[color]) }
    return {
      ...plateOf(game, color),
      time: clockText(seconds),
      extra: note,
      low: isRunning && seconds < HURRY,
    }
  }
  return (
    <PairSheet>
      <Players plates={{ B: plate('B'), W: plate('W') }} bottom={me} active={count ? null : turn}>
        <PlayersStatus>{statusText(game, state, { own, fox }, now, i18n)}</PlayersStatus>
      </Players>
      <Chips
        items={[
          `${n}×${n}`,
          t('Коми {k}', { k: num(komi) }),
          handicap > 1 ? t('Фора {n} камень|Фора {n} камня|Фора {n} камней', { n: handicap }) : '',
          isEarly(game) ? t('В зачёт с хода {n}', { n: valid }) : '',
          t('Подсказок нет ни у кого'),
        ]}
      />
      <Keys table={table} isLinked={own && fox} />
    </PairSheet>
  )
}

function Keys({ table, isLinked }: { table: FoxTable; isLinked: boolean }) {
  const { t } = useI18n()
  const { game, isSending, isResigning } = useStore(table.state)
  const { count, busy, plea, moves, me } = game!
  const isStuck = isSending || !!busy || !isLinked
  if (count?.stage === 'request' || count?.stage === 'offer')
    return (
      <SheetEnd row>
        <Button disabled={isStuck} onClick={() => table.answer(false)}>
          {t('Играть дальше')}
        </Button>
        <Button variant="primary" data-main disabled={isStuck} onClick={() => table.answer(true)}>
          {count.stage === 'offer' ? t('Согласиться') : t('Посчитать')}
        </Button>
      </SheetEnd>
    )
  if (isResigning)
    return (
      <SheetEnd row>
        <Button onClick={() => table.askResign(false)}>{t('Играть дальше')}</Button>
        <Button variant="primary" data-main disabled={isSending || !isLinked} onClick={() => table.resign()}>
          {t('Сдаться')}
        </Button>
      </SheetEnd>
    )
  if (plea)
    return (
      <SheetEnd row>
        <Button disabled={isStuck} onClick={() => table.reply(false)}>
          {t('Играть дальше')}
        </Button>
        <Button variant="primary" data-main disabled={isStuck} onClick={() => table.reply(true)}>
          {plea === 'undo' ? t('Вернуть ход') : t('Согласиться')}
        </Button>
      </SheetEnd>
    )
  const isMine = isMyTurn(game!) && !isStuck
  const isFree = canAsk(game!) && !isStuck
  return (
    <SheetEnd row>
      <Button disabled={!isLinked} onClick={() => table.askResign(true)}>
        {t('Сдаться')}
      </Button>
      <Button disabled={!isMine} onClick={() => table.askCount()}>
        {t('Посчитать')}
      </Button>
      <Button disabled={!isFree || !moves.some(({ c }) => c === me)} onClick={() => table.ask('undo')}>
        {t('Вернуть ход')}
      </Button>
      <Button disabled={!isFree || !moves.length} onClick={() => table.ask('draw')}>
        {t('Ничья')}
      </Button>
      <Button disabled={!isMine} onClick={() => table.pass()}>
        {t('Пас')}
      </Button>
    </SheetEnd>
  )
}
