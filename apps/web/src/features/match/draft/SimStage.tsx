// Полноэкранная симуляция экрана партии: закрывает вкладки «Разработки» и меню, как настоящая партия.
import type { Point } from '@tropa/go'
import { useLayoutEffect, useMemo, useState } from 'react'
import { paintAs, turnTo, useEscape } from '../../../nav/index.ts'
import { estimateScore, pickNear, replayMoves, type SimScenario } from './scenarios.ts'
import {
  type HelpLeft,
  PlayDock,
  PlayerQuickBar,
  ResultDock,
  ReviewDock,
  RivalStrip,
  TopBar,
} from './SimBars.tsx'
import { SimBoard } from './SimBoard.tsx'
import styles from './SimStage.module.css'

type PlayAction = 'sand' | 'tea' | 'fan' | 'pass' | 'stay' | 'flag'

function useSim(scenario: SimScenario) {
  const [moves, setMoves] = useState<readonly Point[]>(scenario.moves)
  const [step, setStep] = useState(scenario.moves.length)
  const [coords, setCoords] = useState(false)
  const [land, setLand] = useState(scenario.kind === 'result')
  const [hint, setHint] = useState<Point | null>(null)
  const [showBest, setShowBest] = useState(true)
  const [resigning, setResigning] = useState(false)
  const [say, setSay] = useState(scenario.say)
  const [help, setHelp] = useState<HelpLeft>({ tea: 3, sand: 3, fan: 3 })

  const shownMoves = scenario.kind === 'review' ? moves.slice(0, step) : moves
  const state = useMemo(() => replayMoves(scenario.size, shownMoves), [scenario.size, shownMoves])
  const score = useMemo(
    () => estimateScore(state.board, state.captured, scenario.komi),
    [state.board, state.captured, scenario.komi],
  )
  const reviewNote = scenario.kind === 'review' ? scenario.notes?.[step] : undefined
  const activeHint = scenario.kind === 'review' ? (showBest ? (reviewNote?.best ?? null) : null) : hint
  const isPlay = scenario.kind === 'play' || scenario.kind === 'online'
  return {
    moves,
    setMoves,
    shownMoves,
    step,
    setStep,
    coords,
    toggleCoords: () => setCoords((on) => !on),
    land,
    setLand,
    toggleLand: () => setLand((on) => !on),
    setHint,
    showBest,
    toggleBest: () => setShowBest((on) => !on),
    resigning,
    setResigning,
    say: reviewNote?.text ?? say,
    setSay,
    help,
    setHelp,
    state,
    score,
    activeHint,
    isPlay,
  }
}

type Sim = ReturnType<typeof useSim>

function runAction(sim: Sim, action: PlayAction, leave: () => void) {
  if (action === 'stay') return sim.setResigning(false)
  if (action === 'flag') return leave()
  if (action === 'pass') {
    sim.setSay('Вы спасовали. Партия переходит к подсчёту.')
    return sim.setLand(true)
  }
  if (action === 'sand' && sim.moves.length >= 2) {
    sim.setMoves((old) => old.slice(0, -2))
    sim.setHint(null)
    sim.setHelp((old) => ({ ...old, sand: Math.max(0, old.sand - 1) }))
    return sim.setSay('Ход возвращён. Попробуйте другой вариант.')
  }
  if (action === 'tea') {
    const best = pickNear(sim.state.board, sim.state.turn, sim.state.last)
    sim.setHint(best)
    sim.setHelp((old) => ({ ...old, tea: Math.max(0, old.tea - 1) }))
    return sim.setSay(best ? `Посмотрите на пункт ${best}.` : 'Хороших ходов уже почти не осталось.')
  }
  if (action === 'fan') {
    sim.toggleLand()
    sim.setHelp((old) => ({ ...old, fan: Math.max(0, old.fan - 1) }))
    sim.setSay(`Оценка: Чёрные ${sim.score.black} · Белые ${sim.score.white}.`)
  }
}

function SimPanel({ scenario, sim, leave }: { scenario: SimScenario; sim: Sim; leave: () => void }) {
  return (
    <aside className={styles['panel']}>
      <RivalStrip
        rival={scenario.rival}
        say={sim.say}
        captured={sim.state.captured.W}
        clock={scenario.clocks?.rival}
        isTurn={sim.isPlay && sim.state.turn === 'W'}
      />
      <PlayerQuickBar
        captured={sim.state.captured.B}
        clock={scenario.clocks?.me}
        isTurn={sim.isPlay && sim.state.turn === 'B'}
        land={sim.land}
        coords={sim.coords}
        onLand={sim.toggleLand}
        onCoords={sim.toggleCoords}
      />
      {sim.isPlay && (
        <PlayDock
          kind={scenario.kind}
          help={sim.help}
          canUndo={sim.moves.length >= 2}
          resigning={sim.resigning}
          onAction={(action) => runAction(sim, action, leave)}
        />
      )}
      {scenario.kind === 'review' && (
        <ReviewDock
          step={sim.step}
          total={sim.moves.length}
          showBest={sim.showBest}
          onStep={sim.setStep}
          onToggleBest={sim.toggleBest}
        />
      )}
      {scenario.kind === 'result' && (
        <ResultDock
          black={sim.score.black}
          white={sim.score.white}
          reward={scenario.reward}
          onReview={() => turnTo({ screen: 'dev', tool: 'match', page: 'review' })}
          onAgain={() => turnTo({ screen: 'dev', tool: 'match', page: 'play' })}
        />
      )}
    </aside>
  )
}

export function SimStage({ scenario }: { scenario: SimScenario }) {
  const leave = () => turnTo({ screen: 'dev', tool: 'match' })
  useEscape(leave)
  useLayoutEffect(() => paintAs(scenario.district, 'ground2'), [scenario.district])
  const sim = useSim(scenario)

  const onPlay = (point: Point) => {
    if (!sim.isPlay || sim.state.board.at(point)) return
    const nextBoard = sim.state.board.copy()
    if (!nextBoard.play({ point, color: sim.state.turn }).ok) return
    const reply = pickNear(nextBoard, sim.state.turn === 'B' ? 'W' : 'B', point)
    sim.setMoves((old) => (reply ? [...old, point, reply] : [...old, point]))
    sim.setHint(null)
    sim.setResigning(false)
    sim.setSay(reply ? `Ответ на ${reply}. Ваш ход.` : 'Соперник пасует. Ваш ход.')
  }

  return (
    <div className={styles['stage']}>
      <TopBar
        scenario={scenario}
        movesCount={sim.shownMoves.length}
        onLeave={leave}
        onResign={sim.isPlay ? () => sim.setResigning(true) : undefined}
      />
      <div className={styles['body']}>
        <div className={styles['boardWrap']}>
          <SimBoard
            board={sim.state.board}
            turn={sim.state.turn}
            last={sim.state.last}
            hint={sim.activeHint}
            coords={sim.coords}
            showLand={sim.land}
            canPlay={sim.isPlay}
            className={styles['board']}
            onPlay={onPlay}
          />
        </div>
        <SimPanel scenario={scenario} sim={sim} leave={leave} />
      </div>
    </div>
  )
}
