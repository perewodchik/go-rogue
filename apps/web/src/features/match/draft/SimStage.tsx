// Полноэкранный стол симуляции: 1-в-1 настоящая партия (движок, сцена, подсчёт, разбор) + сайдбар.
import { findScene } from '@tropa/board'
import { districts, type District } from '@tropa/content'
import type { Point } from '@tropa/go'
import { Icon } from '@tropa/ui'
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
import { MatchSheet } from '../MatchSheet.tsx'
import { playMatch } from '../scenario.ts'
import { simSeat } from '../terms.ts'
import { type BoardSize, buildLog, DEFAULT_MOVES, type SimOptions, type SimScenario } from './scenarios.ts'
import { AimBar, PhoneBottom, PhoneTop } from './SimControls.tsx'
import { SimSidebar } from './SimSidebar.tsx'
import styles from './SimStage.module.css'

const OPT_KEY = 'tropa.sim.options'
const readOptions = (): SimOptions => {
  const saved = readJson<Partial<SimOptions>>(OPT_KEY)
  return { arrows: !!saved?.arrows, confirm: !!saved?.confirm }
}

function useTablePaint(district: Pick<District, 'id' | 'scene'>): void {
  const { scene, light } = useSettings()
  const top = findScene(scene === 'auto' ? district.scene : scene).top?.[light ? 0 : 1] ?? 'ground2'
  useLayoutEffect(() => paintAs(district.id, top), [district.id, district.scene, top])
}

export function SimStage({ scenario }: { scenario: SimScenario }) {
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
          size={size}
          options={options}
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
  size: BoardSize
  options: SimOptions
  sidebar: boolean
  onOpenSidebar(): void
  onCloseSidebar(): void
  onRestart(): void
  onLeave(): void
}

function SimInstance(props: InstanceProps) {
  const { scenario, size, options, sidebar, onOpenSidebar, onCloseSidebar, onRestart, onLeave } = props
  const isPhone = useIsPhone()
  const { land } = useSettings()
  const [match, setMatch] = useState<Match | null>(null)
  const [aimed, setAimed] = useState<Point | null>(null)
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
      home={home}
      isPhone={isPhone}
      options={options}
      aimed={aimed}
      setAimed={setAimed}
      onOpenSidebar={onOpenSidebar}
      onExit={exit}
    />
  )
}

function StageView(props: {
  match: Match
  home: District
  isPhone: boolean
  options: SimOptions
  aimed: Point | null
  setAimed(point: Point | null): void
  onOpenSidebar(): void
  onExit(): void
}) {
  const { match, home, isPhone, options, aimed, setAimed, onOpenSidebar, onExit } = props
  const { desk } = match
  const cheers = useStore(desk.state, (state) => state.cheers)
  const card = useStore(match.state, (state) => state.card)
  const canAim = !!card && !card.busy && card.turn === match.game.me

  const onBoardCapture = (event: MouseEvent) => {
    if (!options.confirm || !canAim) return
    event.stopPropagation()
    const picked = desk.table.pick(event.clientX, event.clientY)
    setAimed(desk.table.aimAt(picked))
  }
  const moveAim = (dx: number, dy: number) => setAimed(desk.table.moveCursor(dx, dy))
  const confirmAim = () => {
    if (desk.table.chooseCursor()) setAimed(null)
  }

  return (
    <div className={styles['stage']} data-stage>
      <div className={styles['sceneBox']} onClickCapture={onBoardCapture}>
        <SceneHost table={desk.table} home={home.scene} takesFocus />
      </div>
      {isPhone ? (
        <>
          <PhoneTop match={match} onLeave={onExit} onOpenSettings={onOpenSidebar} />
          <PhoneBottom
            match={match}
            options={options}
            aimed={aimed}
            onMove={moveAim}
            onConfirm={confirmAim}
          />
        </>
      ) : (
        <DesktopChrome
          match={match}
          options={options}
          aimed={aimed}
          canAim={canAim}
          onMove={moveAim}
          onConfirm={confirmAim}
          onOpenSidebar={onOpenSidebar}
          onExit={onExit}
        />
      )}
      {cheers > 0 && <Cheer key={cheers} />}
    </div>
  )
}

function DesktopChrome(props: {
  match: Match
  options: SimOptions
  aimed: Point | null
  canAim: boolean
  onMove(dx: number, dy: number): void
  onConfirm(): void
  onOpenSidebar(): void
  onExit(): void
}) {
  const { match, options, aimed, canAim, onMove, onConfirm, onOpenSidebar, onExit } = props
  const card = useStore(match.state, (state) => state.card)
  return (
    <>
      <button type="button" className={styles['leave']} onClick={onExit}>
        <Icon name="leave" />
        <span>Выйти</span>
      </button>
      <button type="button" className={styles['look']} onClick={onOpenSidebar}>
        <Icon name="palette" />
        <span>Опции</span>
      </button>
      {card && (
        <div className={styles['deskAim']}>
          <AimBar
            options={options}
            aimed={aimed}
            size={match.game.board.size}
            disabled={!canAim}
            onMove={onMove}
            onConfirm={onConfirm}
          />
        </div>
      )}
      <MatchSheet match={match} />
    </>
  )
}
