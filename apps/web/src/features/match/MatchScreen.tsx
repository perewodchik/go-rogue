import { useState } from 'react'
import { type Activity, close } from '../../nav/index.ts'
import { Stage, useDesk } from '../../table/index.ts'
import { insightOf } from './control.ts'
import { Game } from './game.ts'
import { Match } from './match.ts'
import { playMatch } from './scenario.ts'
import { seatOf } from './terms.ts'
import { useStageGame } from './use-stage-game.tsx'

/** Партия с персонажем: шаг тропы, позиция, свободная или незаконченная. */
export function MatchScreen({ activity }: { activity: Activity }) {
  const [match, setMatch] = useState<Match | null>(null)
  useDesk(async (opened) => {
    const seat = seatOf(activity)
    if (!seat) return close()
    const started = new Match(opened, new Game(seat))
    opened.match = insightOf(started)
    setMatch(started)
    await playMatch(started)
  })
  return match && <MatchTable match={match} />
}

function MatchTable({ match }: { match: Match }) {
  const game = useStageGame(match)
  return <Stage desk={match.desk} district={match.game.terms.district} game={game} onLeave={() => close()} />
}
