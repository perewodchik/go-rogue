// Полноэкранный стол симуляции: сцена, партия на ней и настройки.
import { findScene } from '@tropa/board'
import { districts, type District } from '@tropa/content'
import { useEffect, useLayoutEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { setSetting, useSettings } from '../../../model/index.ts'
import { paintAs, turnTo, useEscape, usePlace } from '../../../nav/index.ts'
import { readJson, writeJson } from '../../../platform/index.ts'
import { useDesk } from '../../../table/index.ts'
import { insightOf } from '../control.ts'
import { Game } from '../game.ts'
import { Match } from '../match.ts'
import { playMatch } from '../scenario.ts'
import { simSeat } from '../terms.ts'
import { dimmed, paperOf, useIsNight } from './night.ts'
import { buildLog, DEFAULT_MOVES, type SimOptions, type SimScenario } from './scenarios.ts'
import type { SettingsProps, SettingsTab } from './Settings.tsx'
import { foeInfo } from './sides.ts'
import { type DrawerName, type SimGameProps, Table } from './Table.tsx'
import { useLayout } from './use-room.ts'

const OPT_KEY = 'tropa.sim.v4'
const DEFAULTS: SimOptions = { night: 'auto', arrows: false, confirm: true, letters: true, hurry: true }
const readOptions = (): SimOptions => ({ ...DEFAULTS, ...readJson<Partial<SimOptions>>(OPT_KEY) })

function useTablePaint(district: Pick<District, 'id' | 'scene'>, isNight: boolean): void {
  const { scene } = useSettings()
  const { isWide } = useLayout()
  // На высоком окне верхний лист доходит до самого края, и строка с часами его продолжает.
  const table = findScene(scene === 'auto' ? district.scene : scene).top?.[0] ?? 'ground2'
  const paper = paperOf(district.id, isNight)
  const top = !isWide ? paper : isNight ? dimmed(table) : table
  useLayoutEffect(() => paintAs(district.id, top), [district.id, district.scene, top])
  // За краем страницы, например вокруг клавиатуры, айфон показывает её подложку.
  useLayoutEffect(() => {
    const layers = [document.documentElement, document.body]
    for (const { style } of layers) style.background = paper
    return () => {
      for (const { style } of layers) style.background = ''
    }
  }, [paper])
  // Встали из-за стола: строка с часами снова цвета страницы.
  useLayoutEffect(() => () => usePlace.setState({ top: null }), [])
}

export function SimStage({ scenario }: { scenario: SimScenario }) {
  const [mode, setMode] = useState(scenario.mode)
  const [size, setSize] = useState(scenario.size)
  const [run, setRun] = useState(0)
  const [drawer, setDrawer] = useState<DrawerName | null>(null)
  const [tab, setTab] = useState<SettingsTab>('game')
  const [options, setOptions] = useState(readOptions)
  // Живой свет всегда включён.
  useEffect(() => setSetting('light', true), [])
  const settings: SettingsProps = {
    ...{ mode, size, options, tab },
    onTab: setTab,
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
  useTablePaint(home, useIsNight(settings.options.night))
  useEffect(() => desk?.table.setLandShown(land), [desk, land])
  const exit = () => {
    desk?.leave()
    leave()
  }
  useEscape(exit)
  return match && <Table {...props} match={match} home={home.scene} onExit={exit} />
}
