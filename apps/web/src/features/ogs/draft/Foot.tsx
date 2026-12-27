import { Button, NoteBox } from '@tropa/ui'
import { type ReactNode, useEffect, useState } from 'react'
import { clockText } from '../../../table/index.ts'
import styles from './Setup.module.css'
import type { Wait, Waiting } from './use-wait.ts'

/** Низ карточки: кнопки, а пока ждём соперника, сколько уже ждём. */
export function Foot({ wait, children }: { wait: Wait; children: ReactNode }) {
  const { waiting, flaw, stop } = wait
  return (
    <div className={styles['foot']}>
      {flaw && (
        <NoteBox small tone="bad" role="alert">
          {flaw}
        </NoteBox>
      )}
      {waiting ? <WaitingLine waiting={waiting} onStop={stop} /> : children}
    </div>
  )
}

function WaitingLine({ waiting, onStop }: { waiting: Waiting; onStop(): void }) {
  const [passed, setPassed] = useState('0:00')
  useEffect(() => {
    const timer = setInterval(() => setPassed(clockText((Date.now() - waiting.since) / 1000)), 500)
    return () => clearInterval(timer)
  }, [waiting])
  return (
    <div className={styles['waiting']} role="status">
      <p>
        <b>{waiting.text}</b>
        <span aria-hidden>{passed}</span>
      </p>
      <Button onClick={onStop}>Отменить</Button>
    </div>
  )
}
