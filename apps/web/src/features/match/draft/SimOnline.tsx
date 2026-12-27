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
import { AimBar } from './AimBar.tsx'
import { MODE_META, type SimMode, type SimOptions, type SimScenario } from './scenarios.ts'
import styles from './SimStage.module.css'

export function foeInfo(mode: SimMode, scenario: SimScenario) {
  const meta = MODE_META[mode]
  const same = mode === scenario.mode
  return {
    name: (same && scenario.onlineName) || meta.foe,
    rank: (same && scenario.onlineRank) || meta.foeRank,
    myRank: (same && scenario.myRank) || meta.myRank,
  }
}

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
        return { ...old, [active]: next <= 0 ? 30 : next }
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
  const foe = foeInfo(mode, scenario)
  const extra = mode === 'friend' ? '10 мин' : '3×30 с'
  return {
    W: {
      name: foe.name,
      note: `${foe.rank} · снято ${card.captured.W}`,
      time: clockText(seconds.W),
      extra,
      low: card.turn === 'W' && seconds.W <= 10,
    },
    B: {
      name: 'Вы',
      note: `${foe.myRank} · снято ${card.captured.B}`,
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
  match: Match
  notice: string
  showInlinePass: boolean
}) {
  const { mode, scenario, card, match, notice, showInlinePass } = props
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
      <Players plates={plates} bottom="B" active={card.turn} />
      <Chips items={onlineChips(mode, match.game.board.size)} />
      <div className={styles['statusRow']}>
        <PlayersStatus>{status}</PlayersStatus>
        {showInlinePass && !card.resigning && (
          <Button disabled={card.busy} onClick={() => match.press('pass')}>
            Пас
          </Button>
        )}
      </div>
    </section>
  )
}

export function DesktopChrome(props: {
  match: Match
  scenario: SimScenario
  mode: SimMode
  options: SimOptions
  aimed: Point | null
  canAim: boolean
  unread: number
  notice: string
  onNotice(text: string): void
  onMove(dx: number, dy: number): void
  onConfirm(): void
  onOpenSidebar(): void
  onExit(): void
}) {
  const { match, scenario, mode, options, aimed, canAim, unread, notice, onNotice, onMove, onConfirm } = props
  const card = useStore(match.state, (state) => state.card)
  const hasChat = mode !== 'bot'
  return (
    <>
      <button type="button" className={styles['leave']} onClick={props.onExit}>
        <Icon name="leave" />
        <span>Выйти</span>
      </button>
      <button type="button" className={styles['look']} onClick={props.onOpenSidebar}>
        <Icon name={hasChat ? 'talk' : 'palette'} />
        <span>{hasChat ? 'Чат и опции' : 'Опции'}</span>
        {hasChat && unread > 0 && <b className={styles['unread']}>{unread}</b>}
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
        <Button onClick={() => match.press('resign')}>Сдаться</Button>
        {mode === 'fox' && (
          <Button disabled={card.busy} onClick={() => match.press('fan')}>
            Посчитать
          </Button>
        )}
        <Button disabled={card.busy || !card.canTakeBack} onClick={() => match.press('sand')}>
          Вернуть ход
        </Button>
        {mode === 'fox' && (
          <Button disabled={card.busy} onClick={() => onNotice('Запрос на ничью отправлен.')}>
            Ничья
          </Button>
        )}
        <Button variant="primary" disabled={card.busy} onClick={() => match.press('pass')}>
          Пас
        </Button>
      </SheetEnd>
    </PairSheet>
  )
}
