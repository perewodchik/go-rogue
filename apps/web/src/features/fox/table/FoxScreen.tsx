// Партия на Fox. Доска, сцены и камни те же, что у соперников с тропы.
import { useState } from 'react'
import { useStore } from 'zustand'
import { currentDistrict, getSaved } from '../../../model/index.ts'
import { close } from '../../../nav/index.ts'
import { type Desk, Stage, useDesk, useTitleCall } from '../../../table/index.ts'
import { FoxTable } from './FoxTable.ts'
import { isMyTurn } from './status.ts'
import { useStageGame } from './use-stage-game.tsx'

export function FoxScreen() {
  const [table, setTable] = useState<FoxTable | null>(null)
  const desk = useDesk((opened) => {
    setTable(new FoxTable(opened))
    return Promise.resolve()
  })
  return desk && table && <FoxGameTable desk={desk} table={table} />
}

function FoxGameTable({ desk, table }: { desk: Desk; table: FoxTable }) {
  useTitleCall(useStore(table.state, ({ game }) => !!game && isMyTurn(game)))
  const leave = () => {
    desk.leave()
    close({ screen: 'play', section: 'fox' })
  }
  const game = useStageGame(table, leave)
  return <Stage desk={desk} district={currentDistrict(getSaved())} game={game} isOnline onLeave={leave} />
}
