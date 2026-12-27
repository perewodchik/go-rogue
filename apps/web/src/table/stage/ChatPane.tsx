import { useI18n } from '@tropa/i18n'
import { cx, Icon, TextInput } from '@tropa/ui'
import { type FormEvent, useLayoutEffect, useRef, useState } from 'react'
import styles from './ChatPane.module.css'
import type { StageChat } from './types.ts'

/** Переписка. canWrite: под ней строка для ответа. */
export function ChatPane({ chat, canWrite }: { chat: StageChat; canWrite: boolean }) {
  const { t } = useI18n()
  const { letters, send } = chat
  const log = useRef<HTMLOListElement>(null)
  useLayoutEffect(() => {
    const list = log.current!
    const toEnd = () => void (list.scrollTop = list.scrollHeight)
    toEnd()
    // Открылась клавиатура: последнее сообщение не прячется под строку ответа.
    const observer = new ResizeObserver(toEnd)
    observer.observe(list)
    return () => observer.disconnect()
  }, [letters.length])
  return (
    <div className={styles['chat']}>
      <ol ref={log} aria-live="polite" aria-label={t('Чат')}>
        {letters.map(({ id, isMine, author, at, text }) => (
          <li key={id} className={cx(isMine && styles['mine'])}>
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

function Compose({ onSend }: { onSend: StageChat['send'] }) {
  const { t } = useI18n()
  const [draft, setDraft] = useState('')
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const text = draft.trim()
    if (!text) return
    setDraft('')
    if ((await onSend(text)) === false) setDraft((typed) => typed || text)
  }
  return (
    <form onSubmit={(event) => void submit(event)}>
      <TextInput
        maxLength={140}
        autoComplete="off"
        aria-label={t('Сообщение')}
        placeholder={t('Написать сопернику')}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
      />
      <button type="submit" aria-label={t('Отправить')} disabled={!draft.trim()}>
        <Icon name="send" />
      </button>
    </form>
  )
}
