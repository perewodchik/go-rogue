// Полноэкранный стол симуляции: сцена, партия на ней и настройки.
import { findScene } from '@tropa/board'
import { districts, type District } from '@tropa/content'
import { useEffect, useLayoutEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { setSetting, useSettings } from '../../../model/index.ts'
import { paintAs, turnTo, useEscape } from '../../../nav/index.ts'
import { readJson, writeJson } from '../../../platform/index.ts'
import { useDesk } from '../../../table/index.ts'
import { insightOf } from '../control.ts'
import { Game } from '../game.ts'
import { Match } from '../match.ts'
import { playMatch } from '../scenario.ts'
import { simSeat } from '../terms.ts'
import { buildLog, DEFAULT_MOVES, type SimOptions, type SimScenario } from './scenarios.ts'
import type { SettingsProps } from './Settings.tsx'
import { foeInfo } from './sides.ts'
import { type DrawerName, type SimGameProps, Table } from './Table.tsx'

const OPT_KEY = 'tropa.sim.v3'
/** Пока не выбрали: ход подтверждают везде, стрелки нужны пальцу. */
const readOptions = (): SimOptions => {
  const saved = readJson<Partial<SimOptions>>(OPT_KEY)
  const arrows = saved?.arrows ?? matchMedia('(pointer: coarse)').matches
  return { arrows, confirm: arrows || (saved?.confirm ?? true) }
}

function useTablePaint(district: Pick<District, 'id' | 'scene'>): void {
  const { scene } = useSettings()
  const top = findScene(scene === 'auto' ? district.scene : scene).top?.[0] ?? 'ground2'
  useLayoutEffect(() => paintAs(district.id, top), [district.id, district.scene, top])
}

export function SimStage({ scenario }: { scenario: SimScenario }) {
  const [mode, setMode] = useState(scenario.mode)
  const [size, setSize] = useState(scenario.size)
  const [run, setRun] = useState(0)
  const [drawer, setDrawer] = useState<DrawerName | null>(null)
  const [options, setOptions] = useState(readOptions)
  // Живой свет всегда включён.
  useEffect(() => setSetting('light', true), [])
  const settings: Omit<SettingsProps, 'terms'> = {
    ...{ mode, size, options },
    onMode: setMode,
    onSize: setSize,
    onOptions(next) {
      writeJson(OPT_KEY, next)
      setOptions(next)
    },
    onRestart() {
      setRun((n) => n + 1)
      setDrawer(null)
    },
  }
  return createPortal(
    <SimGame key={`${mode}-${size}-${run}`} {...{ scenario, settings, drawer }} onDrawer={setDrawer} />,
    document.body,
  )
}

function SimGame(props: SimGameProps) {
  const { scenario, settings } = props
  const { mode, size, onRestart } = settings
  const { land } = useSettings()
  const [match, setMatch] = useState<Match | null>(null)
  const home = districts.find(({ id }) => id === scenario.district)!
  const leave = () => turnTo({ screen: 'dev', tool: 'match' })
  const desk = useDesk(async (opened) => {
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
  useTablePaint(home)
  useEffect(() => desk?.table.setLandShown(land), [desk, land])
  const exit = () => {
    desk?.leave()
    leave()
  }
  useEscape(exit)
  return match && <Table {...props} match={match} home={home.scene} onExit={exit} />
}
