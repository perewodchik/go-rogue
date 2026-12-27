// Полноэкранный стол симуляции: доска внизу под пальцами, прицел ← ↑ ↓ →, режимы Бот / Друг / OGS / Fox.
import { findScene } from '@tropa/board'
import { districts, type District } from '@tropa/content'
import type { Point } from '@tropa/go'
import { cx } from '@tropa/ui'
import { type MouseEvent, useEffect, useLayoutEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useStore } from 'zustand'
import { useSettings } from '../../../model/index.ts'
import { paintAs, turnTo, useEscape } from '../../../nav/index.ts'
import { readJson, writeJson } from '../../../platform/index.ts'
import { Cheer, SceneHost, useDesk, useIsPhone } from '../../../table/index.ts'
import { insightOf } from '../control.ts'
import { Game } from '../game.ts'
import { Match } from '../match.ts'
import { playMatch } from '../scenario.ts'
import { simSeat } from '../terms.ts'
import {
  type BoardSize,
  buildLog,
  DEFAULT_MOVES,
  type SimMode,
  type SimOptions,
  type SimScenario,
} from './scenarios.ts'
import { PhoneChrome } from './SimControls.tsx'
import { DesktopChrome } from './SimOnline.tsx'
import { SimSidebar } from './SimSidebar.tsx'
import styles from './SimStage.module.css'

const OPT_KEY = 'tropa.sim.v2'
/** По умолчанию включаем стрелки и подтверждение хода, чтобы их сразу было видно и удобно тестировать. */
const readOptions = (): SimOptions => {
  const saved = readJson<Partial<SimOptions>>(OPT_KEY)
  return { arrows: saved?.arrows ?? true, confirm: saved?.confirm ?? true }
}

function useTablePaint(district: Pick<District, 'id' | 'scene'>): void {
  const { scene, light } = useSettings()
  const top = findScene(scene === 'auto' ? district.scene : scene).top?.[light ? 0 : 1] ?? 'ground2'
  useLayoutEffect(() => paintAs(district.id, top), [district.id, district.scene, top])
}

export function SimStage({ scenario }: { scenario: SimScenario }) {
  const [mode, setMode] = useState<SimMode>(scenario.mode)
  const [size, setSize] = useState<BoardSize>(scenario.size)
  const [run, setRun] = useState(0)
  const [sidebar, setSidebar] = useState(false)
  const [options, setOptions] = useState<SimOptions>(readOptions)

  const leave = () => turnTo({ screen: 'dev', tool: 'match' })
  const saveOptions = (next: SimOptions) => {
    writeJson(OPT_KEY, next)
    setOptions(next)
  }
  const changeSize = (next: BoardSize) => {
    setSize(next)
    setRun((n) => n + 1)
  }

  return createPortal(
    <>
      <SimInstance
        key={`${scenario.id}-${size}-${run}`}
        scenario={scenario}
        mode={mode}
        size={size}
        options={options}
        sidebar={sidebar}
        onOpenSidebar={() => setSidebar(true)}
        onCloseSidebar={() => setSidebar(false)}
        onRestart={() => setRun((n) => n + 1)}
        onLeave={leave}
      />
      {sidebar && (
        <SimSidebar
          mode={mode}
          size={size}
          options={options}
          onMode={setMode}
          onSize={changeSize}
          onOptions={saveOptions}
          onClose={() => setSidebar(false)}
        />
      )}
    </>,
    document.body,
  )
}

interface InstanceProps {
  scenario: SimScenario
  mode: SimMode
  size: BoardSize
  options: SimOptions
  sidebar: boolean
  onOpenSidebar(): void
  onCloseSidebar(): void
  onRestart(): void
  onLeave(): void
}

function SimInstance(props: InstanceProps) {
  const { scenario, mode, size, options, sidebar, onOpenSidebar, onCloseSidebar, onRestart, onLeave } = props
  const isPhone = useIsPhone()
  const { land } = useSettings()
  const [match, setMatch] = useState<Match | null>(null)
  const home = districts.find(({ id }) => id === scenario.district)!

  const desk = useDesk(async (opened) => {
    const coords = size === scenario.size ? scenario.moves : DEFAULT_MOVES[size]
    const seat = simSeat({
      rival: scenario.rival,
      size,
      district: scenario.district,
      ...(scenario.handicap && { handicap: scenario.handicap }),
      log: buildLog(coords),
      onDone: (again) => (again ? onRestart() : onLeave()),
    })
    const started = new Match(opened, new Game(seat))
    opened.match = insightOf(started)
    setMatch(started)
    await playMatch(started)
  })

  useTablePaint(home)
  useEffect(() => {
    desk?.table.setLandShown(land)
  }, [desk, land])

  const exit = () => {
    desk?.leave()
    onLeave()
  }
  useEscape(exit)
  useEscape(sidebar ? onCloseSidebar : null)

  if (!desk || !match) return null
  return (
    <StageView
      match={match}
      scenario={scenario}
      mode={mode}
      home={home}
      isPhone={isPhone}
      options={options}
      onOpenSidebar={onOpenSidebar}
      onExit={exit}
    />
  )
}

function useAimState(match: Match, options: SimOptions, canAim: boolean) {
  const { desk } = match
  const [aimed, setAimed] = useState<Point | null>(null)
  useEffect(() => {
    if (!canAim) return setAimed(null)
    if (options.arrows && !desk.table.aimed) setAimed(desk.table.moveCursor(0, 0))
  }, [canAim, options.arrows, desk])
  const capture = (event: MouseEvent) => {
    if (!options.confirm || !canAim) return
    event.stopPropagation()
    setAimed(desk.table.aimAt(desk.table.pick(event.clientX, event.clientY)))
  }
  const move = (dx: number, dy: number) => setAimed(desk.table.moveCursor(dx, dy))
  const confirm = () => {
    if (desk.table.chooseCursor()) setAimed(null)
  }
  return { aimed, capture, move, confirm }
}

function StageView(props: {
  match: Match
  scenario: SimScenario
  mode: SimMode
  home: District
  isPhone: boolean
  options: SimOptions
  onOpenSidebar(): void
  onExit(): void
}) {
  const { match, scenario, mode, home, isPhone, options, onOpenSidebar, onExit } = props
  const [notice, setNotice] = useState('')
  const cheers = useStore(match.desk.state, (state) => state.cheers)
  const card = useStore(match.state, (state) => state.card)
  const canAim = !!card && !card.busy && card.turn === match.game.me
  const hasAimRow = !!card && (options.arrows || options.confirm)
  const aim = useAimState(match, options, canAim)

  return (
    <div className={cx(styles['stage'], hasAimRow && styles['withAim'])} data-stage>
      <div className={styles['sceneBox']} onClickCapture={aim.capture}>
        <SceneHost table={match.desk.table} home={home.scene} takesFocus />
      </div>
      {isPhone ? (
        <PhoneChrome
          match={match}
          scenario={scenario}
          mode={mode}
          options={options}
          aimed={aim.aimed}
          notice={notice}
          onNotice={setNotice}
          onMove={aim.move}
          onConfirm={aim.confirm}
          onLeave={onExit}
          onOpenSettings={onOpenSidebar}
        />
      ) : (
        <DesktopChrome
          match={match}
          scenario={scenario}
          mode={mode}
          options={options}
          aimed={aim.aimed}
          canAim={canAim}
          notice={notice}
          onNotice={setNotice}
          onMove={aim.move}
          onConfirm={aim.confirm}
          onOpenSidebar={onOpenSidebar}
          onExit={onExit}
        />
      )}
      {cheers > 0 && <Cheer key={cheers} />}
    </div>
  )
}
