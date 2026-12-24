import { useI18n } from '@tropa/i18n'
import { Button, type ButtonProps, cx } from '@tropa/ui'
import { useEffect, useRef, useState } from 'react'
import { copyText } from '../../platform/index.ts'
import styles from './CopyButton.module.css'

const SHOWN = 1800
/** Копирует текст и на пару секунд говорит, получилось ли. */
export function CopyButton({
  text,
  children,
  ...look
}: { text: string } & Pick<ButtonProps, 'variant' | 'children'>) {
  const { t } = useI18n()
  const [isCopied, setCopied] = useState<boolean | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  const copy = async () => {
    setCopied(await copyText(text))
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setCopied(null), SHOWN)
  }
  return (
    <Button
      {...look}
      className={cx(isCopied && look.variant === 'primary' && styles['done'])}
      onClick={() => void copy()}
    >
      {isCopied === null ? children : isCopied ? t('Скопировано') : t('Не вышло')}
    </Button>
  )
}
