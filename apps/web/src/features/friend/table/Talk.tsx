import { useI18n } from '@tropa/i18n'
import { Button, cx, Icon, StoneDot, TextInput } from '@tropa/ui'
import { type FormEvent, useLayoutEffect, useRef, useState } from 'react'
import { useStore } from 'zustand'
import type { FriendSession } from './FriendSession.ts'
import styles from './Talk.module.css'

const SHOWN = 40
/** Переписка игроков. Зритель её не видит. */
export function Talk({ session, className }: { session: FriendSession; className?: string }) {
  const { t } = useI18n()
  const { talk, you, phase } = useStore(session.state, (state) => state.game)
  const list = useRef<HTMLOListElement>(null)
  const [text, setText] = useState('')
  useLayoutEffect(() => void (list.current!.scrollTop = 1e6), [talk.length])
  const hints =
    phase === 'end' ? [t('Спасибо за партию'), t('Хорошая игра')] : [t('Здравствуйте'), t('Хорошей игры')]
  const say = async (event: FormEvent) => {
    event.preventDefault()
    const line = text.trim()
    if (!line) return
    setText('')
    if (!(await session.talk(line))) setText((typed) => typed || line)
  }
  return (
    <div className={cx(styles['talk'], className)}>
      <ol ref={list} aria-live="polite" aria-label={t('Разговор')}>
        {talk.slice(-SHOWN).map(({ c, t: line, at }, i) => (
          <li key={`${at}-${i}`} className={c === you ? styles['mine'] : ''}>
            <StoneDot color={c} />
            <span>{line}</span>
          </li>
        ))}
        {!talk.length && (
          <li className={styles['hints']}>
            {hints.map((hint) => (
              <Button key={hint} onClick={() => void session.talk(hint)}>
                {hint}
              </Button>
            ))}
          </li>
        )}
      </ol>
      <form onSubmit={(event) => void say(event)}>
        <TextInput
          maxLength={140}
          autoComplete="off"
          aria-label={t('Реплика')}
          placeholder={t('Написать сопернику')}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        <button aria-label={t('Отправить')}>
          <Icon name="forward" />
        </button>
      </form>
    </div>
  )
}
