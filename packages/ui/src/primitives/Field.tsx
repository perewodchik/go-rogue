import { type InputHTMLAttributes, type ReactNode, type Ref, useId, useState } from 'react'
import { cx } from '../cx.ts'
import styles from './Field.module.css'

type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'className'> & { ref?: Ref<HTMLInputElement> }

/** Поле без подписи: подпись должна стоять рядом или в aria-label. */
export function TextInput(props: InputProps) {
  return <input className={styles['input']} {...props} />
}

interface FieldLook {
  label: string
  /** Подсказка под полем. */
  note?: string
  /** Ошибка встаёт на место подсказки. */
  error?: string | null
}
export type FieldProps = FieldLook & InputProps

function Frame({
  id,
  label,
  note,
  error,
  children,
}: FieldLook & { id: string; children(input: InputProps): ReactNode }) {
  const hint = error || note
  return (
    <div className={cx(styles['field'], error && styles['bad'])}>
      <label htmlFor={id}>{label}</label>
      {children({ id, 'aria-describedby': hint ? `${id}-note` : undefined, 'aria-invalid': !!error })}
      {hint && <p id={`${id}-note`}>{hint}</p>}
    </div>
  )
}

/** Подпись, поле, подсказка или ошибка. */
export function Field({ label, note, error, ...input }: FieldProps) {
  const id = useId()
  return (
    <Frame {...{ id, label, note, error }}>
      {(frame) => <TextInput autoComplete="off" {...input} {...frame} />}
    </Frame>
  )
}

/** Пароль, который можно показать. */
export function PasswordField({
  label,
  note,
  error,
  show,
  hide,
  ...input
}: FieldProps & { show: string; hide: string }) {
  const id = useId()
  const [seen, setSeen] = useState(false)
  return (
    <Frame {...{ id, label, note, error }}>
      {(frame) => (
        <div className={styles['password']}>
          <TextInput maxLength={200} {...input} {...frame} type={seen ? 'text' : 'password'} />
          <button type="button" aria-pressed={seen} onClick={() => setSeen(!seen)}>
            {seen ? hide : show}
          </button>
        </div>
      )}
    </Frame>
  )
}
