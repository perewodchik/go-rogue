// Партия на OGS: своя или чужая. Доска, сцены и камни те же, что у соперников с тропы.
import { useState } from 'react'
import { currentDistrict, getSaved } from '../../../model/index.ts'
import { close } from '../../../nav/index.ts'
import { type Desk, Stage, useDesk } from '../../../table/index.ts'
import { LiveSession } from './LiveSession.ts'
import { useStageGame } from './use-stage-game.tsx'

export function LiveScreen({ id }: { id: number }) {
  const [session, setSession] = useState<LiveSession | null>(null)
  const desk = useDesk((opened) => {
    setSession(new LiveSession(opened, id))
    return Promise.resolve()
  })
  return desk && session && <LiveTable desk={desk} session={session} />
}

function LiveTable({ desk, session }: { desk: Desk; session: LiveSession }) {
  const leave = () => {
    desk.leave()
    close()
  }
  const game = useStageGame(session, leave)
  return <Stage desk={desk} district={currentDistrict(getSaved())} game={game} isOnline onLeave={leave} />
}
