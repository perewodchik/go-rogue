// Вид партии против живого человека (По ссылке, OGS, Fox): общие карточки игроков + широкий десктоп с чатом.
import type { Color } from '@tropa/go'
import { Button, Chips, Icon } from '@tropa/ui'
import { useEffect, useState } from 'react'
import { useStore } from 'zustand'
import { clockText, PairSheet, PlayersStatus, SheetEnd } from '../../../table/index.ts'
import { MatchSheet } from '../MatchSheet.tsx'
import type { Match, PlayCard } from '../match.ts'
import { MatchPlates, type PlateData } from './MatchPlates.tsx'
import { MODE_META, type SimMode, type SimScenario } from './scenarios.ts'
import { type ChatMsg, ChatPane } from './SimSidebar.tsx'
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
): readonly [PlateData, PlateData] {
  const foe = foeInfo(mode, scenario)
  const extra = mode === 'friend' ? '10 мин' : '3×30 с'
  return [
    {
      color: 'W',
      name: foe.name,
      rank: foe.rank,
      captured: card.captured.W,
      time: clockText(seconds.W),
      extra,
      low: card.turn === 'W' && seconds.W <= 10,
      active: card.turn === 'W',
    },
    {
      color: 'B',
      name: 'Вы',
      rank: foe.myRank,
      captured: card.captured.B,
      time: clockText(seconds.B),
      extra,
      low: card.turn === 'B' && seconds.B <= 10,
      active: card.turn === 'B',
    },
  ]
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
  const status = notice
    ? notice
    : card.resigning
      ? 'Сдаться? Партия запишется как поражение.'
      : card.busy
        ? `${plates[0].name} обдумывает ход…`
        : `Ход ${card.moves + 1}. Ваша очередь.`
  return (
    <section className={styles['upperCard']}>
      <MatchPlates plates={plates} />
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

/** Десктоп: никакой клавиатуры, кнопка «Вид» слева снизу, а в правом широком блоке — встроенный чат. */
export function DesktopChrome(props: {
  match: Match
  scenario: SimScenario
  mode: SimMode
  messages: readonly ChatMsg[]
  notice: string
  onSend(text: string): void
  onNotice(text: string): void
  onOpenLook(): void
  onExit(): void
}) {
  const { match, scenario, mode, messages, notice, onSend, onNotice, onOpenLook, onExit } = props
  const card = useStore(match.state, (state) => state.card)
  return (
    <>
      <button type="button" className={styles['leave']} onClick={onExit}>
        <Icon name="leave" />
        <span>Выйти</span>
      </button>
      <button type="button" className={styles['look']} onClick={onOpenLook}>
        <Icon name="palette" />
        <span>Вид</span>
      </button>
      {mode !== 'bot' && card ? (
        <OnlineDesktopSheet
          mode={mode}
          scenario={scenario}
          match={match}
          card={card}
          messages={messages}
          notice={notice}
          onSend={onSend}
          onNotice={onNotice}
        />
      ) : (
        <MatchSheet match={match} />
      )}
    </>
  )
}

function OnlineDesktopSheet(props: {
  mode: SimMode
  scenario: SimScenario
  match: Match
  card: PlayCard
  messages: readonly ChatMsg[]
  notice: string
  onSend(text: string): void
  onNotice(text: string): void
}) {
  const { mode, scenario, match, card, messages, notice, onSend, onNotice } = props
  const clocks = useSimClocks(mode, card.busy ? 'W' : card.turn)
  const plates = buildPlates(mode, scenario, card, clocks)
  const status = notice || (card.busy ? `${plates[0].name} думает…` : `Ход ${card.moves + 1}. Ваш ход.`)
  return (
    <PairSheet tall className={styles['deskSheet']}>
      <MatchPlates plates={plates} />
      <Chips items={onlineChips(mode, match.game.board.size)} />
      <PlayersStatus>{status}</PlayersStatus>
      <div className={styles['deskChat']}>
        <ChatPane messages={messages} onSend={onSend} />
      </div>
      <SheetEnd row>
        <Button onClick={() => match.press('resign')}>Сдаться</Button>
        {mode === 'fox' && (
          <Button disabled={card.busy} onClick={() => match.press('fan')}>
            Посчитать
          </Button>
        )}
        <Button disabled={card.busy || !card.canTakeBack} onClick={() => match.press('sand')}>
          Назад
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
