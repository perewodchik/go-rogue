// Полноэкранный стол симуляции: тот же, что в настоящей партии, а соперник, часы и чат выдуманы.
import { districts } from '@tropa/content'
import { type ReactNode, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { setSetting } from '../../../model/index.ts'
import { turnTo } from '../../../nav/index.ts'
import { Stage, type StageView, useDesk } from '../../../table/index.ts'
import { insightOf } from '../control.ts'
import { Game } from '../game.ts'
import { Match } from '../match.ts'
import { playMatch } from '../scenario.ts'
import { simSeat } from '../terms.ts'
import { type BoardSize, buildLog, DEFAULT_MOVES, type SimMode, type SimScenario } from './scenarios.ts'
import { SimSettings } from './SimSettings.tsx'
import { foeInfo, useSimGame } from './use-sim-game.ts'

const leave = () => turnTo({ screen: 'dev', tool: 'match' })

export function SimStage({ scenario }: { scenario: SimScenario }) {
  const [mode, setMode] = useState(scenario.mode)
  const [size, setSize] = useState(scenario.size)
  const [run, setRun] = useState(0)
  // Живёт дольше партии: в настройках меняют доску, и они остаются открытыми.
  const view = useState<StageView>({ drawer: null, tab: 'game' })
  // Живой свет всегда включён.
  useEffect(() => setSetting('light', true), [])
  const restart = () => {
    setRun((n) => n + 1)
    view[1]({ ...view[0], drawer: null })
  }
  return createPortal(
    <SimMatch
      key={`${mode}-${size}-${run}`}
      {...{ scenario, mode, size, view }}
      onRestart={restart}
      settings={<SimSettings {...{ mode, size }} onMode={setMode} onSize={setSize} onRestart={restart} />}
    />,
    document.body,
  )
}

interface SimMatchProps {
  scenario: SimScenario
  mode: SimMode
  size: BoardSize
  view: readonly [StageView, (next: StageView) => void]
  settings: ReactNode
  onRestart(): void
}
function SimMatch(props: SimMatchProps) {
  const { scenario, mode, size, onRestart } = props
  const [match, setMatch] = useState<Match | null>(null)
  useDesk(async (opened) => {
    const seat = simSeat({
      rival: scenario.rival,
      size,
      district: scenario.district,
      ...(scenario.handicap && { handicap: scenario.handicap }),
      ...(mode !== 'bot' && { foeName: foeInfo(mode, scenario).name }),
      log: buildLog(size === scenario.size ? scenario.moves : DEFAULT_MOVES[size]),
      onDone: (again) => (again ? onRestart() : leave()),
    })
    const started = new Match(opened, new Game(seat))
    opened.match = insightOf(started)
    setMatch(started)
    await playMatch(started)
  })
  return match && <SimTable {...props} match={match} />
}

function SimTable({ match, scenario, mode, view, settings }: SimMatchProps & { match: Match }) {
  const game = useSimGame(match, mode, scenario)
  const home = districts.find(({ id }) => id === scenario.district)!
  return (
    <Stage
      desk={match.desk}
      district={home}
      game={game}
      isOnline={mode !== 'bot'}
      view={view}
      extra={{ label: 'Тест', content: settings }}
      onLeave={leave}
    />
  )
}
