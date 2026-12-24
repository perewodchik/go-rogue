import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode, Ref } from 'react'
import { cx } from '../cx.ts'
import { Icon, type IconName } from '../icons/Icon.tsx'
import styles from './Button.module.css'

interface Look {
  /** primary одна на экран. danger то, чего не вернуть. */
  variant?: 'primary' | 'secondary' | 'danger'
  /** Во всю ширину. */
  wide?: boolean
  icon?: IconName
  children?: ReactNode
}
export interface ButtonProps extends Look, ButtonHTMLAttributes<HTMLButtonElement> {
  ref?: Ref<HTMLButtonElement>
}
export interface ButtonLinkProps extends Look, AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string
}

const look = ({ variant = 'secondary', wide }: Look, className?: string) =>
  cx(
    styles['button'],
    variant === 'primary' ? styles['primary'] : styles['secondary'],
    variant === 'danger' && styles['danger'],
    wide && styles['wide'],
    className,
  )

export function Button({ variant, wide, icon, className, children, type = 'button', ...rest }: ButtonProps) {
  return (
    <button type={type} className={look({ variant, wide }, className)} {...rest}>
      {icon && <Icon name={icon} />}
      {children}
    </button>
  )
}

interface FileButtonProps extends Look {
  accept: string
  onFile(file: File): void
}
/** Кнопка, которая открывает файл. Тот же файл можно выбрать и второй раз. */
export function FileButton({ variant, wide, accept, onFile, children }: FileButtonProps) {
  return (
    <label className={look({ variant, wide }, styles['file'])}>
      {children}
      <input
        type="file"
        accept={accept}
        onChange={({ target }) => {
          const file = target.files?.[0]
          if (file) onFile(file)
          target.value = ''
        }}
      />
    </label>
  )
}

/** Ссылка, которая выглядит кнопкой. */
export function ButtonLink({ variant, wide, icon, className, children, ...rest }: ButtonLinkProps) {
  return (
    <a className={look({ variant, wide }, className)} {...rest}>
      {icon && <Icon name={icon} />}
      {children}
    </a>
  )
}
