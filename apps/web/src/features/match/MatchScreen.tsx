import { useI18n } from '@tropa/i18n'
import { useState } from 'react'
import { type Activity, close } from '../../nav/index.ts'
import { TableScreen, useDesk, useIsPhone } from '../../table/index.ts'
import { insightOf } from './control.ts'
import { Game } from './game.ts'
import { Match } from './match.ts'
import { MatchSheet } from './MatchSheet.tsx'
import { playMatch } from './scenario.ts'
import { seatOf } from './terms.ts'

/** Партия с персонажем: шаг тропы, позиция, свободная или незаконченная. */
export function MatchScreen({ activity }: { activity: Activity }) {
  const { t } = useI18n()
  const isPhone = useIsPhone()
  const [match, setMatch] = useState<Match | null>(null)
  const desk = useDesk(async (opened) => {
    const seat = seatOf(activity)
    if (!seat) return close()
    const started = new Match(opened, new Game(seat))
    opened.match = insightOf(started)
    setMatch(started)
    await playMatch(started)
  })
  if (!desk || !match) return null
  const { terms } = match.game
  return (
    <TableScreen
      desk={desk}
      district={terms.district}
      leaveLabel={terms.free || terms.start ? t('Выйти') : undefined}
      low={isPhone ? 'sheet' : undefined}
    >
      <MatchSheet match={match} isOver={isPhone} />
    </TableScreen>
  )
}
