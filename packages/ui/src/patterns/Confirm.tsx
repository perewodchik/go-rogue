import type { FormEvent, ReactNode } from 'react'
import { Button } from '../primitives/Button.tsx'
import styles from './Confirm.module.css'

export interface ConfirmProps {
  title?: string
  text?: string
  /** Например поле с паролем. */
  children?: ReactNode
  yes: string
  no: string
  danger?: boolean
  busy?: boolean
  onYes(): void
  onNo(): void
}

/** «Точно?» прямо на месте кнопки, без окна поверх страницы. */
export function Confirm({ title, text, children, yes, no, danger = true, busy, onYes, onNo }: ConfirmProps) {
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!busy) onYes()
  }
  return (
    <form className={styles['confirm']} noValidate onSubmit={submit}>
      {title && <b>{title}</b>}
      {text && <p>{text}</p>}
      {children}
      <div className={styles['actions']}>
        <Button onClick={onNo}>{no}</Button>
        <Button
          type="submit"
          variant={danger ? 'danger' : 'primary'}
          className={danger ? undefined : styles['main']}
          disabled={busy}
        >
          {yes}
        </Button>
      </div>
    </form>
  )
}
