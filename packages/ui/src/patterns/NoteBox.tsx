import type { HTMLAttributes } from 'react'
import { cx } from '../cx.ts'
import styles from './NoteBox.module.css'

export interface NoteBoxProps extends HTMLAttributes<HTMLParagraphElement> {
  tone?: 'plain' | 'ok' | 'bad'
  /** Мельче: пояснение в карточке, а не ответ урока. */
  small?: boolean
}

/** Пояснение, удача или ошибка. */
export function NoteBox({ tone = 'plain', small, className, ...rest }: NoteBoxProps) {
  const look = [styles['note'], tone !== 'plain' && styles[tone], small && styles['small'], className]
  return <p className={cx(...look)} {...rest} />
}
