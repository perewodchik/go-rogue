import { Button, Icon, Segmented, Switch } from '@tropa/ui'
import { type FormEvent, type TouchEvent, useEffect, useRef, useState } from 'react'
import { LookPicker, LookSwitches } from '../../../table/index.ts'
import type { Match, PlayCard } from '../match.ts'
import type { BoardSize, SimMode, SimOptions } from './scenarios.ts'
import styles from './SimSidebar.module.css'

export type SidebarTab = 'chat' | 'settings'

export interface ChatMsg {
  id: number
  from: 'me' | 'foe'
  author: string
  text: string
  at: string
}

const MODES: { value: SimMode; label: string }[] = [
  { value: 'bot', label: 'Бот' },
  { value: 'friend', label: 'Друг' },
  { value: 'ogs', label: 'OGS' },
  { value: 'fox', label: 'Fox' },
]
const SIZES: { value: BoardSize; label: string }[] = [
  { value: 9, label: '9×9' },
  { value: 13, label: '13×13' },
  { value: 19, label: '19×19' },
]
const LOOK_TABS = [
  { value: 'scene', label: 'Сцена' },
  { value: 'board', label: 'Доска' },
  { value: 'stones', label: 'Камни' },
] as const
/** Живой свет всегда включён и убран из опций. */
const SWITCHES = ['coords', 'land', 'sound'] as const

export interface SimSidebarProps {
  mode: SimMode
  size: BoardSize
  options: SimOptions
  initialTab: SidebarTab
  isPhone: boolean
  match: Match
  card: PlayCard | null
  messages: readonly ChatMsg[]
  onSend(text: string): void
  onNotice(text: string): void
  onMode(mode: SimMode): void
  onSize(size: BoardSize): void
  onOptions(next: SimOptions): void
  onClose(): void
}

function useSwipeClose(onClose: () => void) {
  const start = useRef<{ x: number; y: number } | null>(null)
  const [drag, setDrag] = useState(0)
  const onTouchStart = (event: TouchEvent) => {
    const touch = event.touches[0]
    if (touch) start.current = { x: touch.clientX, y: touch.clientY }
  }
  const onTouchMove = (event: TouchEvent) => {
    const touch = event.touches[0]
    if (!start.current || !touch) return
    const dx = touch.clientX - start.current.x
    const dy = Math.abs(touch.clientY - start.current.y)
    if (dx > 10 && dx > dy) setDrag(dx)
  }
  const onTouchEnd = () => {
    if (drag > 72) onClose()
    setDrag(0)
    start.current = null
  }
  return { drag, onTouchStart, onTouchMove, onTouchEnd }
}

/** Сайдбар без табов: «Чат» открывает чат, «⋯» / «Вид» — меню (на мобилке прокручено к действиям). */
export function SimSidebar(props: SimSidebarProps) {
  const { initialTab, isPhone, onClose } = props
  const isChat = initialTab === 'chat' && props.mode !== 'bot'
  const swipe = useSwipeClose(onClose)
  const panel = useRef<HTMLElement>(null)

  useEffect(() => {
    if (!isChat && isPhone && panel.current) panel.current.scrollTop = panel.current.scrollHeight
  }, [isChat, isPhone])

  return (
    <div className={styles['backdrop']} onClick={onClose}>
      <aside
        ref={panel}
        className={styles['sidebar']}
        style={swipe.drag ? { transform: `translateX(${swipe.drag}px)`, transition: 'none' } : undefined}
        onClick={(event) => event.stopPropagation()}
        onTouchStart={swipe.onTouchStart}
        onTouchMove={swipe.onTouchMove}
        onTouchEnd={swipe.onTouchEnd}
      >
        <header className={styles['head']}>
          <h2>{isChat ? 'Чат' : isPhone ? 'Меню' : 'Вид'}</h2>
          <button type="button" className={styles['close']} aria-label="Закрыть" onClick={onClose}>
            <Icon name="close" />
          </button>
        </header>
        {isChat ? <ChatPane {...props} /> : <MenuPane {...props} />}
      </aside>
    </div>
  )
}

function SendIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} aria-hidden="true">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M21 3 10 14M21 3l-6.5 18a.55.55 0 0 1-1 0L10 14l-7-3.5a.55.55 0 0 1 0-1L21 3z"
      />
    </svg>
  )
}

export function ChatPane({ messages, onSend }: Pick<SimSidebarProps, 'messages' | 'onSend'>) {
  const [draft, setDraft] = useState('')
  const submit = (event: FormEvent) => {
    event.preventDefault()
    const clean = draft.trim()
    if (!clean) return
    onSend(clean)
    setDraft('')
  }
  return (
    <div className={styles['chatWrap']}>
      <ul className={styles['log']}>
        {messages.map((msg) => (
          <li key={msg.id} className={msg.from === 'me' ? styles['mine'] : styles['theirs']}>
            <span>
              <b>{msg.author}</b>
              <time>{msg.at}</time>
            </span>
            <p>{msg.text}</p>
          </li>
        ))}
      </ul>
      <form className={styles['compose']} onSubmit={submit}>
        <input
          type="text"
          value={draft}
          placeholder="Написать сопернику…"
          onChange={(event) => setDraft(event.target.value)}
        />
        <button type="submit" className={styles['sendBtn']} aria-label="Отправить" disabled={!draft.trim()}>
          <SendIcon />
        </button>
      </form>
    </div>
  )
}

function PartyActions(props: {
  mode: SimMode
  match: Match
  card: PlayCard
  onNotice(text: string): void
  onClose(): void
}) {
  const { mode, match, card, onNotice, onClose } = props
  const act = (fn: () => void) => {
    fn()
    onClose()
  }
  const title = mode === 'fox' ? 'Fox' : mode === 'ogs' ? 'OGS' : mode === 'friend' ? 'По ссылке' : 'С ботом'
  return (
    <section className={styles['section']}>
      <h3>Действия партии ({title})</h3>
      <div className={styles['actGrid']}>
        {mode !== 'bot' && (
          <Button disabled={card.busy || !card.canTakeBack} onClick={() => act(() => match.press('sand'))}>
            Вернуть ход
          </Button>
        )}
        {mode === 'fox' && (
          <>
            <Button disabled={card.busy} onClick={() => act(() => match.press('fan'))}>
              Посчитать
            </Button>
            <Button
              disabled={card.busy}
              onClick={() => act(() => onNotice('Запрос на ничью отправлен сопернику.'))}
            >
              Ничья
            </Button>
          </>
        )}
        <Button onClick={() => act(() => match.press('resign'))}>Сдаться</Button>
      </div>
    </section>
  )
}

function MenuPane(props: SimSidebarProps) {
  const { mode, size, options, isPhone, match, card, onNotice, onMode, onSize, onOptions, onClose } = props
  const [kind, setKind] = useState<'scene' | 'board' | 'stones'>('board')
  const eq = styles['equalTabs']
  return (
    <>
      <section className={styles['section']}>
        <h3>Оформление стола</h3>
        <Segmented tabs label="Вид" className={eq} options={LOOK_TABS} value={kind} onChange={setKind} />
        <LookPicker compact kind={kind} label="Оформление" />
      </section>
      <section className={styles['section']}>
        <h3>Поле и звук</h3>
        <LookSwitches only={SWITCHES} className={styles['switches']} />
      </section>
      <section className={styles['section']}>
        <h3>Режим и доска</h3>
        <Segmented label="Режим партии" className={eq} options={MODES} value={mode} onChange={onMode} />
        <Segmented label="Размер доски" className={eq} options={SIZES} value={size} onChange={onSize} />
      </section>
      {isPhone && (
        <section className={styles['section']}>
          <h3>Управление на телефоне</h3>
          <div className={styles['switches']}>
            <Switch
              label="Клавиатура-стрелки (← ↑ ↓ →)"
              on={options.arrows}
              onChange={(arrows) => onOptions({ arrows, confirm: arrows ? true : options.confirm })}
            />
            <Switch
              label="Подтверждение хода кнопкой"
              on={options.confirm || options.arrows}
              onChange={(confirm) => onOptions({ arrows: confirm ? options.arrows : false, confirm })}
            />
          </div>
        </section>
      )}
      {isPhone && card && <PartyActions {...{ mode, match, card, onNotice, onClose }} />}
    </>
  )
}
