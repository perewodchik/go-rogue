// Полноэкранный стол симуляции: адаптация под телефон, квадратные окна и широкий десктоп с чатом.
import { findScene } from '@tropa/board'
import { districts, type District } from '@tropa/content'
import type { Point } from '@tropa/go'
import { type MouseEvent, useEffect, useLayoutEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useStore } from 'zustand'
import { setSetting, useSettings } from '../../../model/index.ts'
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
import { type SidebarTab, SimSidebar } from './SimSidebar.tsx'
import { useIsStacked, useSimChat } from './use-sim-chat.ts'
import styles from './SimStage.module.css'

const OPT_KEY = 'tropa.sim.v2'
const readOptions = (): SimOptions => {
  const saved = readJson<Partial<SimOptions>>(OPT_KEY)
  const arrows = saved?.arrows ?? true
  return { arrows, confirm: arrows ? true : (saved?.confirm ?? true) }
}

function useTablePaint(district: Pick<District, 'id' | 'scene'>): void {
  const { scene } = useSettings()
  const top = findScene(scene === 'auto' ? district.scene : scene).top?.[0] ?? 'ground2'
  useLayoutEffect(() => paintAs(district.id, top), [district.id, district.scene, top])
}

export function SimStage({ scenario }: { scenario: SimScenario }) {
  const [mode, setMode] = useState<SimMode>(scenario.mode)
  const [size, setSize] = useState<BoardSize>(scenario.size)
  const [run, setRun] = useState(0)
  const [sidebarTab, setSidebarTab] = useState<SidebarTab | null>(null)
  const [options, setOptions] = useState<SimOptions>(readOptions)

  // Живой свет всегда включён.
  useEffect(() => setSetting('light', true), [])

  const leave = () => turnTo({ screen: 'dev', tool: 'match' })
  const saveOptions = (next: SimOptions) => {
    const normalized: SimOptions = { arrows: next.arrows, confirm: next.arrows ? true : next.confirm }
    writeJson(OPT_KEY, normalized)
    setOptions(normalized)
  }
  const changeSize = (next: BoardSize) => {
    setSize(next)
    setRun((n) => n + 1)
  }

  return createPortal(
    <SimInstance
      key={`${scenario.id}-${size}-${run}`}
      scenario={scenario}
      mode={mode}
      size={size}
      options={options}
      sidebarTab={sidebarTab}
      onMode={setMode}
      onSize={changeSize}
      onOptions={saveOptions}
      onOpenSidebar={setSidebarTab}
      onCloseSidebar={() => setSidebarTab(null)}
      onRestart={() => setRun((n) => n + 1)}
      onLeave={leave}
    />,
    document.body,
  )
}

interface InstanceProps {
  scenario: SimScenario
  mode: SimMode
  size: BoardSize
  options: SimOptions
  sidebarTab: SidebarTab | null
  onMode(mode: SimMode): void
  onSize(size: BoardSize): void
  onOptions(next: SimOptions): void
  onOpenSidebar(tab: SidebarTab): void
  onCloseSidebar(): void
  onRestart(): void
  onLeave(): void
}

function SimInstance(props: InstanceProps) {
  const { scenario, mode, size, options, sidebarTab, onOpenSidebar, onCloseSidebar, onRestart, onLeave } =
    props
  const isPhone = useIsPhone()
  const isStacked = useIsStacked()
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
  useEscape(sidebarTab ? onCloseSidebar : null)

  if (!desk || !match) return null
  return (
    <StageView
      match={match}
      scenario={scenario}
      mode={mode}
      size={size}
      home={home}
      isPhone={isPhone}
      isStacked={isStacked}
      options={options}
      sidebarTab={sidebarTab}
      onMode={props.onMode}
      onSize={props.onSize}
      onOptions={props.onOptions}
      onOpenSidebar={onOpenSidebar}
      onCloseSidebar={onCloseSidebar}
      onExit={exit}
    />
  )
}

function useAimState(match: Match, options: SimOptions, canAim: boolean, enabled: boolean) {
  const { desk } = match
  const [aimed, setAimed] = useState<Point | null>(null)
  const activeArrows = enabled && options.arrows
  const needsConfirm = enabled && (options.confirm || options.arrows)
  useEffect(() => {
    if (!canAim || !enabled) return setAimed(null)
    if (activeArrows && !desk.table.aimed) setAimed(desk.table.moveCursor(0, 0))
  }, [canAim, enabled, activeArrows, desk])
  const capture = (event: MouseEvent) => {
    if (!needsConfirm || !canAim) return
    event.stopPropagation()
    setAimed(desk.table.aimAt(desk.table.pick(event.clientX, event.clientY)))
  }
  const move = (dx: number, dy: number) => setAimed(desk.table.moveCursor(dx, dy))
  const confirm = () => {
    if (desk.table.chooseCursor()) setAimed(null)
  }
  return { aimed, capture, move, confirm }
}

interface StageProps {
  match: Match
  scenario: SimScenario
  mode: SimMode
  size: BoardSize
  home: District
  isPhone: boolean
  isStacked: boolean
  options: SimOptions
  sidebarTab: SidebarTab | null
  onMode(mode: SimMode): void
  onSize(size: BoardSize): void
  onOptions(next: SimOptions): void
  onOpenSidebar(tab: SidebarTab): void
  onCloseSidebar(): void
  onExit(): void
}

function StageView(props: StageProps) {
  const { match, scenario, mode, size, home, isPhone, isStacked, options, sidebarTab } = props
  const [notice, setNotice] = useState('')
  const cheers = useStore(match.desk.state, (state) => state.cheers)
  const card = useStore(match.state, (state) => state.card)
  const canAim = !!card && !card.busy && card.turn === match.game.me
  const effectiveOpts: SimOptions = isPhone ? options : { arrows: false, confirm: false }
  const aim = useAimState(match, effectiveOpts, canAim, isPhone)
  const chat = useSimChat(mode, scenario, !isStacked || sidebarTab === 'chat', card?.moves ?? 0)
  return (
    <>
      <div className={styles['stage']} data-stage>
        <div className={styles['sceneBox']} onClickCapture={aim.capture}>
          <SceneHost table={match.desk.table} home={home.scene} takesFocus />
        </div>
        {isStacked ? (
          <PhoneChrome
            {...{ match, scenario, mode, notice }}
            options={effectiveOpts}
            aimed={aim.aimed}
            unread={chat.unread}
            toast={chat.toast}
            onMove={aim.move}
            onConfirm={aim.confirm}
            onLeave={props.onExit}
            onOpenSidebar={props.onOpenSidebar}
          />
        ) : (
          <DesktopChrome
            {...{ match, scenario, mode, notice }}
            messages={chat.messages}
            onSend={chat.send}
            onNotice={setNotice}
            onOpenLook={() => props.onOpenSidebar('settings')}
            onExit={props.onExit}
          />
        )}
        {cheers > 0 && <Cheer key={cheers} />}
      </div>
      {sidebarTab && (
        <SimSidebar
          {...{ mode, size, options, isPhone, match, card }}
          initialTab={sidebarTab}
          messages={chat.messages}
          onSend={chat.send}
          onNotice={setNotice}
          onMode={props.onMode}
          onSize={props.onSize}
          onOptions={props.onOptions}
          onClose={props.onCloseSidebar}
        />
      )}
    </>
  )
}
