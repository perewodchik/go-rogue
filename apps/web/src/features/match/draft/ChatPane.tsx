import { cx, Icon, TextInput } from '@tropa/ui'
import { type FormEvent, useLayoutEffect, useRef, useState } from 'react'
import styles from './ChatPane.module.css'
import type { Chat } from './use-sim-chat.ts'

/** Переписка. canWrite: под ней строка для ответа. */
export function ChatPane({ chat, canWrite }: { chat: Chat; canWrite: boolean }) {
  const { messages, send } = chat
  const log = useRef<HTMLOListElement>(null)
  useLayoutEffect(() => {
    const list = log.current!
    const toEnd = () => void (list.scrollTop = list.scrollHeight)
    toEnd()
    // Открылась клавиатура: последнее сообщение не прячется под строку ответа.
    const observer = new ResizeObserver(toEnd)
    observer.observe(list)
    return () => observer.disconnect()
  }, [messages.length])
  return (
    <div className={styles['chat']}>
      <ol ref={log} aria-live="polite" aria-label="Чат">
        {messages.map(({ id, from, author, at, text }) => (
          <li key={id} className={cx(from === 'me' && styles['mine'])}>
            <small>
              <b>{author}</b> <time>{at}</time>
            </small>
            {text}
          </li>
        ))}
      </ol>
      {canWrite && <Phrases onSend={send} />}
      {canWrite && <Compose onSend={send} />}
    </div>
  )
}

const PHRASES = ['Привет!', 'Удачи!', 'Хороший ход', 'Минутку', 'Промахнулся', 'Спасибо за игру']
/** Готовые фразы: нажали, и сообщение ушло. Клавиатура при этом остаётся как была. */
const Phrases = ({ onSend }: { onSend(text: string): void }) => (
  <div className={styles['phrases']} role="group" aria-label="Готовые фразы">
    {PHRASES.map((text) => (
      <button
        key={text}
        type="button"
        onPointerDown={(event) => event.preventDefault()}
        onClick={() => onSend(text)}
      >
        {text}
      </button>
    ))}
  </div>
)

function Compose({ onSend }: { onSend(text: string): void }) {
  const [draft, setDraft] = useState('')
  const submit = (event: FormEvent) => {
    event.preventDefault()
    const text = draft.trim()
    if (!text) return
    onSend(text)
    setDraft('')
  }
  return (
    <form onSubmit={submit}>
      <TextInput
        maxLength={140}
        autoComplete="off"
        aria-label="Сообщение"
        placeholder="Написать сопернику"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
      />
      <button type="submit" aria-label="Отправить" disabled={!draft.trim()}>
        <Icon name="send" />
      </button>
    </form>
  )
}
