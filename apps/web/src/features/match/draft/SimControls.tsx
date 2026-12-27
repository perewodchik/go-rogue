// Мобильная и десктопная раскладка симуляции: доска ВНИЗУ под пальцами, прицел ← ↑ ↓ → и онлайн-режимы.
import { people } from '@tropa/content'
import { type Color, otherColor, type Point } from '@tropa/go'
import { Button, Chips, cx, Icon, NoteBox, Portrait, StoneDot } from '@tropa/ui'
import { useState } from 'react'
import { useStore } from 'zustand'
import { faceOf } from '../../../model/index.ts'
import { Act, GoButton } from '../../../table/index.ts'
import { HelpButtons } from '../HelpButtons.tsx'
import type { Match, PlayCard } from '../match.ts'
import { nameOf } from '../texts.ts'
import { AimBar } from './AimBar.tsx'
import { MODE_META, type SimMode, type SimOptions, type SimScenario } from './scenarios.ts'
import { OnlineBottomKeys, OnlineUpperCard } from './SimOnline.tsx'
import styles from './SimStage.module.css'

function lineText(card: PlayCard, who: string): string {
  if (card.resigning) return 'Сдаться? Партия запишется как поражение.'
  if (card.tip) return card.tip
  if (card.say) return card.say
  if (card.busy) return `${who} думает…`
  if (card.moves) return `Ход ${card.moves + 1}. Ваша очередь.`
  return 'Поставьте камень на любое пересечение линий.'
}

function PhoneHeader(props: {
  mode: SimMode
  size: number
  foeName: string
  onLeave(): void
  onOpenSettings(): void
}) {
  const { mode, size, foeName, onLeave, onOpenSettings } = props
  const [chatOpen, setChatOpen] = useState(false)
  return (
    <>
      <header className={styles['phoneTop']}>
        <button type="button" className={styles['topBtn']} aria-label="Выйти" onClick={onLeave}>
          <Icon name="leave" />
        </button>
        <span className={styles['modeBadge']}>
          {MODE_META[mode].label} · {size}×{size}
        </span>
        {mode === 'friend' && (
          <button
            type="button"
            className={styles['topBtn']}
            aria-expanded={chatOpen}
            onClick={() => setChatOpen((v) => !v)}
          >
            <Icon name="talk" />
            <span>Чат</span>
            {!chatOpen && <b className={styles['unread']}>1</b>}
          </button>
        )}
        <button type="button" className={styles['topBtn']} onClick={onOpenSettings}>
          <Icon name="palette" />
          <span>Опции</span>
        </button>
      </header>
      {chatOpen && mode === 'friend' && (
        <button type="button" className={styles['chatToast']} onClick={() => setChatOpen(false)}>
          <b>{foeName}</b>
          <span>Хороший ход в углу! Попробуем доиграть до подсчёта :)</span>
        </button>
      )}
    </>
  )
}

export function PhoneChrome(props: {
  match: Match
  scenario: SimScenario
  mode: SimMode
  options: SimOptions
  aimed: Point | null
  notice: string
  onNotice(text: string): void
  onMove(dx: number, dy: number): void
  onConfirm(): void
  onLeave(): void
  onOpenSettings(): void
}) {
  const { match, scenario, mode, options, aimed, notice, onNotice, onMove, onConfirm } = props
  const { card } = useStore(match.state)
  const canAim = !!card && !card.busy && card.turn === match.game.me
  const size = match.game.board.size
  return (
    <>
      <PhoneHeader
        mode={mode}
        size={size}
        foeName={scenario.onlineName || 'Алексей'}
        onLeave={props.onLeave}
        onOpenSettings={props.onOpenSettings}
      />
      {!card ? (
        <PhoneTalk match={match} />
      ) : mode === 'bot' ? (
        <BotUpperCard match={match} card={card} />
      ) : (
        <OnlineUpperCard mode={mode} scenario={scenario} card={card} notice={notice} />
      )}
      {card && (
        <footer className={styles['phoneDock']}>
          <AimBar
            options={options}
            aimed={aimed}
            size={size}
            disabled={!canAim}
            onMove={onMove}
            onConfirm={onConfirm}
          />
          {mode === 'bot' ? (
            <BotBottomKeys card={card} match={match} />
          ) : (
            <OnlineBottomKeys mode={mode} card={card} match={match} onNotice={onNotice} />
          )}
        </footer>
      )}
    </>
  )
}

function BotUpperCard({ match, card }: { match: Match; card: PlayCard }) {
  const { under } = useStore(match.state)
  const { me, rival } = match.game
  const who = nameOf(match.rival)
  return (
    <section className={styles['upperCard']}>
      <div className={styles['botHead']}>
        <Portrait {...faceOf(match.rival)} />
        <div className={styles['botSay']}>
          <div className={styles['botTitle']}>
            <b>{people[match.rival].name}</b>
            <Chips items={under} />
          </div>
          <p>{lineText(card, who)}</p>
        </div>
      </div>
      <div className={styles['plates']}>
        <MiniPlate card={card} color={rival} name={who} status="думает" />
        <MiniPlate card={card} color={me} name="Вы" status="ваш ход" />
      </div>
      {card.help && <HelpButtons card={card} help={card.help} onPress={match.press} />}
    </section>
  )
}

function BotBottomKeys({ card, match }: { card: PlayCard; match: Match }) {
  if (card.resigning)
    return (
      <div className={styles['actions']}>
        <Button onClick={() => match.press('stay')}>Играть дальше</Button>
        <Button variant="primary" onClick={() => match.press('flag')}>
          Сдаться
        </Button>
      </div>
    )
  return (
    <div className={styles['actions']}>
      <Button onClick={() => match.press('resign')}>Сдаться</Button>
      <Button variant="primary" disabled={card.busy} onClick={() => match.press('pass')}>
        Пас
      </Button>
    </div>
  )
}

function MiniPlate(props: { card: PlayCard; color: Color; name: string; status: string }) {
  const { card, color, name, status } = props
  const isTurn = card.turn === color
  const sub = isTurn ? status : card.passed === color ? 'пас' : ''
  return (
    <div className={cx(styles['plate'], isTurn && styles['turn'])}>
      <StoneDot color={color} />
      <span>
        <b>{name}</b>
        {sub && <small>{sub}</small>}
      </span>
      <em className={styles['taken']}>
        <StoneDot color={otherColor(color)} />
        {card.captured[color]}
      </em>
    </div>
  )
}

function PhoneTalk({ match }: { match: Match }) {
  const content = useStore(match.desk.state, (state) => state.content)
  const { title, body, note, act, stone, foot, go, onward, alt } = content
  return (
    <>
      <section className={cx(styles['upperCard'], styles['talkUpper'])}>
        {(title || body || note) && (
          <div className={styles['talkWords']}>
            {title && <h2>{title}</h2>}
            {body && <p>{body}</p>}
            {note && <NoteBox>{note}</NoteBox>}
          </div>
        )}
        {act && <Act stone={stone}>{act}</Act>}
        {foot?.(match.desk.choose)}
      </section>
      {(go || alt) && (
        <footer className={styles['phoneDock']}>
          <div className={styles['actions']}>
            {alt && <Button onClick={() => match.desk.choose('alt')}>{alt}</Button>}
            {go && <GoButton go={go} onward={onward} choose={match.desk.choose} />}
          </div>
        </footer>
      )}
    </>
  )
}
