// Мобильная раскладка симуляции: доска внизу во всю ширину, один ряд кнопок, чат с бейджем сверху.
import { people } from '@tropa/content'
import { type Color, otherColor, type Point } from '@tropa/go'
import { Button, Chips, cx, Icon, NoteBox, Portrait, StoneDot } from '@tropa/ui'
import { useStore } from 'zustand'
import { faceOf } from '../../../model/index.ts'
import { Act, GoButton } from '../../../table/index.ts'
import { HelpButtons } from '../HelpButtons.tsx'
import type { Match, PlayCard } from '../match.ts'
import { nameOf } from '../texts.ts'
import { SingleBottomRow } from './AimBar.tsx'
import { MODE_META, type SimMode, type SimOptions, type SimScenario } from './scenarios.ts'
import { OnlineUpperCard } from './SimOnline.tsx'
import type { ChatMsg, SidebarTab } from './SimSidebar.tsx'
import styles from './SimStage.module.css'

function lineText(card: PlayCard, who: string): string {
  if (card.resigning) return 'Сдаться? Партия запишется как поражение.'
  if (card.tip) return card.tip
  if (card.say) return card.say
  if (card.busy) return `${who} думает…`
  if (card.moves) return `Ход ${card.moves + 1}. Ваша очередь.`
  return 'Поставьте камень на любое пересечение линий.'
}

/** Значок чата (облачко), чтобы отличать от троеточия меню «⋯». */
function ChatIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} aria-hidden="true">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M5 6.5A2.5 2.5 0 0 1 7.5 4h9A2.5 2.5 0 0 1 19 6.5v7a2.5 2.5 0 0 1-2.5 2.5H11l-4.2 3.2A.5.5 0 0 1 6 18.8V16a2 2 0 0 1-1-1.7z"
      />
    </svg>
  )
}

function PhoneHeader(props: {
  mode: SimMode
  size: number
  moves: number
  unread: number
  toast: ChatMsg | null
  onLeave(): void
  onOpenSidebar(tab: SidebarTab): void
}) {
  const { mode, size, moves, unread, toast, onLeave, onOpenSidebar } = props
  const hasChat = mode !== 'bot'
  const info = `${MODE_META[mode].label} · ${size}×${size} · Ход ${moves + 1}`
  return (
    <>
      <header className={styles['phoneTop']}>
        <button type="button" className={styles['topBtn']} aria-label="Выйти" onClick={onLeave}>
          <Icon name="leave" />
        </button>
        <span className={styles['topInfo']}>{info}</span>
        <div className={styles['topRight']}>
          {hasChat && (
            <button type="button" className={styles['topBtn']} onClick={() => onOpenSidebar('chat')}>
              <ChatIcon />
              <span>Чат</span>
              {unread > 0 && (
                <b className={styles['unread']} aria-label={`Новых сообщений: ${unread}`}>
                  {unread}
                </b>
              )}
            </button>
          )}
          <button
            type="button"
            className={styles['topBtn']}
            aria-label="Меню и настройки"
            onClick={() => onOpenSidebar('settings')}
          >
            <Icon name="talk" />
          </button>
        </div>
      </header>
      {hasChat && toast && (
        <button
          type="button"
          className={styles['chatToast']}
          role="alert"
          onClick={() => onOpenSidebar('chat')}
        >
          <b>{toast.author}</b>
          <span>{toast.text}</span>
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
  unread: number
  toast: ChatMsg | null
  notice: string
  onMove(dx: number, dy: number): void
  onConfirm(): void
  onLeave(): void
  onOpenSidebar(tab: SidebarTab): void
}) {
  const { match, scenario, mode, options, aimed, unread, toast, notice, onMove, onConfirm } = props
  const { card } = useStore(match.state)
  const canAim = !!card && !card.busy && card.turn === match.game.me
  const size = match.game.board.size
  return (
    <>
      <PhoneHeader
        {...{ mode, size, unread, toast }}
        moves={card?.moves ?? 0}
        onLeave={props.onLeave}
        onOpenSidebar={props.onOpenSidebar}
      />
      {!card ? (
        <PhoneTalk match={match} />
      ) : mode === 'bot' ? (
        <BotUpperCard match={match} card={card} showInlinePass={options.arrows} />
      ) : (
        <OnlineUpperCard {...{ mode, scenario, card, match, notice }} showInlinePass={options.arrows} />
      )}
      {card && (
        <footer className={styles['phoneDock']}>
          <SingleBottomRow {...{ mode, card, match, options, aimed, size, canAim, onMove, onConfirm }} />
        </footer>
      )}
    </>
  )
}

function BotUpperCard(props: { match: Match; card: PlayCard; showInlinePass: boolean }) {
  const { match, card, showInlinePass } = props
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
          <div className={styles['statusRow']}>
            <p>{lineText(card, who)}</p>
            {showInlinePass && !card.resigning && (
              <Button disabled={card.busy} onClick={() => match.press('pass')}>
                Пас
              </Button>
            )}
          </div>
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
  const { title, body, note, act, stone, foot, go, onward, alt } = useStore(
    match.desk.state,
    (state) => state.content,
  )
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
