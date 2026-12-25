import { useI18n } from '@tropa/i18n'
import type { GameView } from '@tropa/protocol'
import { type ReactNode, useState } from 'react'
import { currentDistrict, getSaved } from '../../model/index.ts'
import { close, type Route } from '../../nav/index.ts'
import { DeskSheet, TableScreen, useDesk } from '../../table/index.ts'
import { type Found, findGameAt, ownRecord } from './find-game.ts'
import { fromFriendGame } from './replays.ts'
import { ReplayScreen } from './ReplayScreen.tsx'

const GAMES: Route = { screen: 'play', section: 'friend' }
interface LinkedGameProps {
  id: string
  back?: Route
  /** Стол для двоих: партия ещё идёт или только что кончилась. */
  table(game: GameView, back: Route, look: (game: GameView) => void): ReactNode
}

/** Партия по адресу #g/<номер>: своя запись, чужая запись или живая партия. */
export function LinkedGameScreen({ id, back = GAMES, table }: LinkedGameProps) {
  const [found, setFound] = useState<Found | null>(() => ownRecord(id))
  if (!found) return <Opening id={id} back={back} onFound={setFound} />
  if ('replay' in found) return <ReplayScreen id={id} replay={found.replay} back={back} />
  return table(found.game, back, (game) => setFound({ replay: fromFriendGame(game) }))
}

function Opening({ id, back, onFound }: { id: string; back: Route; onFound(found: Found): void }) {
  const { t } = useI18n()
  const desk = useDesk(async (opened) => {
    const found = await findGameAt(opened, id)
    if (found) onFound(found)
  })
  if (!desk) return null
  return (
    <TableScreen
      desk={desk}
      district={currentDistrict(getSaved())}
      leaveLabel={t('Выйти')}
      onLeave={() => close(back)}
    >
      <DeskSheet desk={desk} pair />
    </TableScreen>
  )
}
