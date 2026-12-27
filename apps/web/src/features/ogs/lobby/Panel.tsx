// Карточка партии справа: с кем, на каких условиях и одна главная кнопка.
import { useI18n } from '@tropa/i18n'
import { Button, NoteBox, Photo } from '@tropa/ui'
import { type ReactNode, useEffect, useState } from 'react'
import { clockText } from '../../../table/index.ts'
import { useOgs } from '../core/session.ts'
import styles from './Setup.module.css'
import type { Wait, Waiting } from './use-wait.ts'

export interface PanelProps {
  /** Как зовут карточку для диктора. */
  label: string
  title: string
  about?: string
  /** Картинка соперника. Нет: соперник ещё не известен. */
  photo?: string | undefined
  children: ReactNode
  /** Кнопки. Пока ждём соперника, вместо них видно, сколько уже ждём. */
  buttons: ReactNode
  wait: Wait
}
export function Panel({ label, title, about, photo, children, buttons, wait }: PanelProps) {
  const { t } = useI18n()
  const isOffline = useOgs(({ status }) => status !== 'on')
  const { waiting, flaw, stop } = wait
  return (
    <section className={styles['card']} aria-label={label}>
      <header className={styles['head']}>
        {photo !== undefined && <Photo src={photo} name={title} />}
        <div>
          <h2 title={title}>{title}</h2>
          {about && <p>{about}</p>}
        </div>
      </header>
      <div className={styles['terms']}>{children}</div>
      <div className={styles['foot']}>
        {flaw && (
          <NoteBox small tone="bad" role="alert">
            {flaw}
          </NoteBox>
        )}
        {isOffline && !waiting && <NoteBox small>{t('Подключаемся к OGS…')}</NoteBox>}
        {waiting ? <WaitingLine waiting={waiting} onStop={stop} /> : buttons}
      </div>
    </section>
  )
}

interface WaitingLineProps {
  waiting: Waiting
  onStop(): void
  /** Вернуться к условиям, на которых ждём. */
  onOpen?: () => void
}
export function WaitingLine({ waiting, onStop, onOpen }: WaitingLineProps) {
  const { t } = useI18n()
  const [passed, setPassed] = useState('0:00')
  useEffect(() => {
    const timer = setInterval(() => setPassed(clockText((Date.now() - waiting.since) / 1000)), 500)
    return () => clearInterval(timer)
  }, [waiting])
  const text = (
    <>
      <b>{waiting.text}</b>
      <span aria-hidden>{passed}</span>
    </>
  )
  return (
    <div className={styles['waiting']} role="status">
      {onOpen ? (
        <button type="button" className={styles['open']} onClick={onOpen}>
          {text}
        </button>
      ) : (
        <p>{text}</p>
      )}
      <Button onClick={onStop}>{t('Отменить')}</Button>
    </div>
  )
}
