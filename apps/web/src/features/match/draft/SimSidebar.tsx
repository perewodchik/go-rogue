import { Button, Icon, Segmented, Switch } from '@tropa/ui'
import { type FormEvent, useState } from 'react'
import { LookPicker, LookSwitches } from '../../../table/index.ts'
import type { Match, PlayCard } from '../match.ts'
import type { BoardSize, SimMode, SimOptions } from './scenarios.ts'
import styles from './SimSidebar.module.css'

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
const SWITCHES = ['coords', 'land', 'light', 'sound'] as const

export interface SimSidebarProps {
  mode: SimMode
  size: BoardSize
  options: SimOptions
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

/** Сайдбар: для OGS / Fox / Друга открывается сразу на чате и действиях партии, для Бота — на настройках. */
export function SimSidebar(props: SimSidebarProps) {
  const { mode, size, options, match, card, messages, onSend, onNotice, onMode, onSize, onOptions, onClose } =
    props
  const hasChat = mode !== 'bot'
  const [tab, setTab] = useState<'chat' | 'settings'>(hasChat ? 'chat' : 'settings')
  const tabs = [
    { value: 'chat', label: 'Чат и партия' },
    { value: 'settings', label: 'Настройки' },
  ] as const

  return (
    <div className={styles['backdrop']} onClick={onClose}>
      <aside className={styles['sidebar']} onClick={(event) => event.stopPropagation()}>
        <header className={styles['head']}>
          <h2>{hasChat ? (tab === 'chat' ? 'Чат' : 'Настройки') : 'Настройки партии'}</h2>
          <button type="button" className={styles['close']} aria-label="Закрыть" onClick={onClose}>
            <Icon name="close" />
          </button>
        </header>
        {hasChat && <Segmented tabs label="Раздел" options={tabs} value={tab} onChange={setTab} />}
        {hasChat && tab === 'chat' ? (
          <ChatPane
            mode={mode}
            match={match}
            card={card}
            messages={messages}
            onSend={onSend}
            onNotice={onNotice}
            onClose={onClose}
          />
        ) : (
          <SettingsPane
            mode={mode}
            size={size}
            options={options}
            onMode={onMode}
            onSize={onSize}
            onOptions={onOptions}
            onClose={onClose}
          />
        )}
      </aside>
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
  const title = mode === 'fox' ? 'Fox' : mode === 'ogs' ? 'OGS' : 'По ссылке'
  return (
    <section className={styles['partyActs']}>
      <h3>Действия партии ({title})</h3>
      <div className={styles['actGrid']}>
        <Button disabled={card.busy || !card.canTakeBack} onClick={() => act(() => match.press('sand'))}>
          Вернуть ход
        </Button>
        {mode === 'fox' && (
          <>
            <Button disabled={card.busy} onClick={() => act(() => match.press('fan'))}>
              Посчитать
            </Button>
            <Button
              disabled={card.busy}
              onClick={() => act(() => onNotice('Запрос на ничью отправлен сопернику.'))}
            >
              Предложить ничью
            </Button>
          </>
        )}
        <Button onClick={() => act(() => match.press('resign'))}>Сдаться</Button>
      </div>
    </section>
  )
}

function ChatPane(props: {
  mode: SimMode
  match: Match
  card: PlayCard | null
  messages: readonly ChatMsg[]
  onSend(text: string): void
  onNotice(text: string): void
  onClose(): void
}) {
  const { mode, match, card, messages, onSend, onNotice, onClose } = props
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
        <Button variant="primary" type="submit" disabled={!draft.trim()}>
          Отпр.
        </Button>
      </form>
      {card && <PartyActions mode={mode} match={match} card={card} onNotice={onNotice} onClose={onClose} />}
    </div>
  )
}

function SettingsPane(props: {
  mode: SimMode
  size: BoardSize
  options: SimOptions
  onMode(mode: SimMode): void
  onSize(size: BoardSize): void
  onOptions(next: SimOptions): void
  onClose(): void
}) {
  const { mode, size, options, onMode, onSize, onOptions, onClose } = props
  const [kind, setKind] = useState<'scene' | 'board' | 'stones'>('board')
  return (
    <>
      <section className={styles['section']}>
        <h3>Режим и доска</h3>
        <div className={styles['stack']}>
          <span>Против кого</span>
          <Segmented label="Режим партии" options={MODES} value={mode} onChange={onMode} />
        </div>
        <div className={styles['row']}>
          <span>Доска</span>
          <Segmented label="Размер доски" options={SIZES} value={size} onChange={onSize} />
        </div>
      </section>
      <section className={styles['section']}>
        <h3>Управление на телефоне</h3>
        <div className={styles['switches']}>
          <Switch
            label="Клавиатура-стрелки (← ↑ ↓ →)"
            on={options.arrows}
            onChange={(arrows) => onOptions({ ...options, arrows })}
          />
          <Switch
            label="Подтверждение хода кнопкой"
            on={options.confirm}
            onChange={(confirm) => onOptions({ ...options, confirm })}
          />
        </div>
      </section>
      <section className={styles['section']}>
        <h3>Поле и звук</h3>
        <LookSwitches only={SWITCHES} className={styles['switches']} />
      </section>
      <section className={styles['section']}>
        <h3>Оформление стола</h3>
        <Segmented tabs label="Вид" options={LOOK_TABS} value={kind} onChange={setKind} />
        <LookPicker compact kind={kind} label="Оформление" />
      </section>
      <div className={styles['foot']}>
        <Button variant="primary" wide onClick={onClose}>
          Готово
        </Button>
      </div>
    </>
  )
}
