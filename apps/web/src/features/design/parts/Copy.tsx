import { cx } from '@tropa/ui'
import { type ReactNode, useEffect, useState } from 'react'
import { copyText } from '../../../platform/index.ts'
import styles from './Copy.module.css'

interface CopyProps {
  /** Что окажется в буфере. */
  text: string
  /** Без содержимого показывает сам текст. */
  children?: ReactNode
  className?: string
}

/** Имя для кода: нажали, и оно в буфере обмена. */
export function Copy({ text, children, className }: CopyProps) {
  const [isCopied, setCopied] = useState(false)
  useEffect(() => {
    if (!isCopied) return
    const timer = setTimeout(() => setCopied(false), 1200)
    return () => clearTimeout(timer)
  }, [isCopied])
  return (
    <button
      type="button"
      className={cx(styles['copy'], !children && styles['code'], className)}
      title={`Скопировать ${text}`}
      onClick={async () => setCopied(await copyText(text))}
    >
      {children ?? text}
      {isCopied && (
        <em className={styles['copied']} role="status">
          скопировано
        </em>
      )}
    </button>
  )
}
