import { cx, Icon, TextInput } from '@tropa/ui'
import { type FormEvent, useLayoutEffect, useRef, useState } from 'react'
import styles from './ChatPane.module.css'
import type { Chat } from './use-sim-chat.ts'

/** Переписка. canWrite: под ней строка для ответа. */
export function ChatPane({ chat, canWrite }: { chat: Chat; canWrite: boolean }) {
  const { messages, send } = chat
  const log = useRef<HTMLOListElement>(null)
  useLayoutEffect(() => {
    log.current!.scrollTop = log.current!.scrollHeight
  }, [messages.length, canWrite])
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
      {canWrite && <Compose onSend={send} />}
    </div>
  )
}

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
