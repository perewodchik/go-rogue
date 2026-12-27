// Вид партии против живого человека (По ссылке, OGS, Fox) с идущими часами и настоящими плашками игроков.
import type { Color, Point } from '@tropa/go'
import { Button, Chips, Icon } from '@tropa/ui'
import { useEffect, useState } from 'react'
import { useStore } from 'zustand'
import {
  clockText,
  PairSheet,
  type PlayerPlate,
  Players,
  PlayersStatus,
  SheetEnd,
} from '../../../table/index.ts'
import { MatchSheet } from '../MatchSheet.tsx'
import type { Match, PlayCard } from '../match.ts'
import { MODE_META, type SimMode, type SimOptions, type SimScenario } from './scenarios.ts'
import { AimBar } from './AimBar.tsx'
import styles from './SimStage.module.css'

export function useSimClocks(mode: SimMode, active: Color | null) {
  const initial = mode === 'fox' ? { B: 26, W: 29 } : { B: 278, W: 254 }
  const [left, setLeft] = useState(initial)
  useEffect(() => {
    setLeft(mode === 'fox' ? { B: 26, W: 29 } : { B: 278, W: 254 })
  }, [mode])
  useEffect(() => {
    if (!active) return
    const id = setInterval(() => {
      setLeft((old) => {
        const next = old[active] - 1
        const reset = mode === 'fox' ? 30 : 30
        return { ...old, [active]: next <= 0 ? reset : next }
      })
    }, 1000)
    return () => clearInterval(id)
  }, [active, mode])
  return left
}

function buildPlates(
  mode: SimMode,
  scenario: SimScenario,
  card: PlayCard,
  seconds: Record<Color, number>,
): Record<Color, PlayerPlate> {
  const meta = MODE_META[mode]
  const foeName = scenario.onlineName || meta.foe
  const foeRank = scenario.onlineRank || meta.foeRank
  const myRank = scenario.myRank || meta.myRank
  const extra = mode === 'friend' ? '10 мин' : '3×30 с'
  return {
    W: {
      name: foeName,
      note: `${foeRank} · снято ${card.captured.W}`,
      time: clockText(seconds.W),
      extra,
      low: card.turn === 'W' && seconds.W <= 10,
    },
    B: {
      name: 'Вы',
      note: `${myRank} · снято ${card.captured.B}`,
      time: clockText(seconds.B),
      extra,
      low: card.turn === 'B' && seconds.B <= 10,
    },
  }
}

function onlineChips(mode: SimMode, size: number): string[] {
  const base = [`${size}×${size}`, 'Коми 6,5']
  if (mode === 'friend') return [...base, 'По ссылке', 'С другом']
  if (mode === 'ogs') return [...base, 'OGS · В рейтинг', 'Без подсказок']
  return [...base, 'Fox · Бё-ёми', 'В зачёт с хода 10']
}

export function OnlineUpperCard(props: {
  mode: SimMode
  scenario: SimScenario
  card: PlayCard
  notice: string
}) {
  const { mode, scenario, card, notice } = props
  const clocks = useSimClocks(mode, card.busy ? 'W' : card.turn)
  const plates = buildPlates(mode, scenario, card, clocks)
  const foe = plates.W.name
  const status = notice
    ? notice
    : card.resigning
      ? 'Сдаться? Партия запишется как поражение.'
      : card.busy
        ? `${foe} обдумывает ход…`
        : `Ход ${card.moves + 1}. Ваша очередь.`
  return (
    <section className={styles['upperCard']}>
      <Players plates={plates} bottom="B" active={card.turn}>
        <PlayersStatus>{status}</PlayersStatus>
      </Players>
    </section>
  )
}

export function OnlineBottomKeys(props: {
  mode: SimMode
  card: PlayCard
  match: Match
  onNotice(text: string): void
}) {
  const { mode, card, match, onNotice } = props
  if (card.resigning)
    return (
      <div className={styles['actions']}>
        <Button onClick={() => match.press('stay')}>Играть дальше</Button>
        <Button variant="primary" onClick={() => match.press('flag')}>
          Сдаться
        </Button>
      </div>
    )
  if (mode === 'fox')
    return (
      <div className={styles['foxActions']}>
        <Button onClick={() => match.press('resign')}>Сдаться</Button>
        <Button disabled={card.busy} onClick={() => match.press('fan')}>
          Посчитать
        </Button>
        <Button disabled={card.busy || !card.canTakeBack} onClick={() => match.press('sand')}>
          Назад
        </Button>
        <Button disabled={card.busy} onClick={() => onNotice('Запрос на ничью отправлен сопернику.')}>
          Ничья
        </Button>
        <Button variant="primary" disabled={card.busy} onClick={() => match.press('pass')}>
          Пас
        </Button>
      </div>
    )
  return (
    <div className={styles['actions']}>
      <Button onClick={() => match.press('resign')}>Сдаться</Button>
      <Button disabled={card.busy || !card.canTakeBack} onClick={() => match.press('sand')}>
        Вернуть ход
      </Button>
      <Button variant="primary" disabled={card.busy} onClick={() => match.press('pass')}>
        Пас
      </Button>
    </div>
  )
}

export function DesktopChrome(props: {
  match: Match
  scenario: SimScenario
  mode: SimMode
  options: SimOptions
  aimed: Point | null
  canAim: boolean
  notice: string
  onNotice(text: string): void
  onMove(dx: number, dy: number): void
  onConfirm(): void
  onOpenSidebar(): void
  onExit(): void
}) {
  const { match, scenario, mode, options, aimed, canAim, notice, onNotice, onMove, onConfirm } = props
  const card = useStore(match.state, (state) => state.card)
  return (
    <>
      <button type="button" className={styles['leave']} onClick={props.onExit}>
        <Icon name="leave" />
        <span>Выйти</span>
      </button>
      <button type="button" className={styles['look']} onClick={props.onOpenSidebar}>
        <Icon name="palette" />
        <span>Опции</span>
      </button>
      {card && (options.arrows || options.confirm) && (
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
      {mode !== 'bot' && card ? (
        <OnlineDesktopSheet
          mode={mode}
          scenario={scenario}
          match={match}
          card={card}
          notice={notice}
          onNotice={onNotice}
        />
      ) : (
        <MatchSheet match={match} />
      )}
    </>
  )
}

export function OnlineDesktopSheet(props: {
  mode: SimMode
  scenario: SimScenario
  match: Match
  card: PlayCard
  notice: string
  onNotice(text: string): void
}) {
  const { mode, scenario, match, card, notice, onNotice } = props
  const clocks = useSimClocks(mode, card.busy ? 'W' : card.turn)
  const plates = buildPlates(mode, scenario, card, clocks)
  const status = notice || (card.busy ? `${plates.W.name} думает…` : `Ход ${card.moves + 1}. Ваш ход.`)
  return (
    <PairSheet>
      <Players plates={plates} bottom="B" active={card.turn}>
        <PlayersStatus>{status}</PlayersStatus>
      </Players>
      <Chips items={onlineChips(mode, match.game.board.size)} />
      <SheetEnd row>
        <OnlineBottomKeys mode={mode} card={card} match={match} onNotice={onNotice} />
      </SheetEnd>
    </PairSheet>
  )
}
