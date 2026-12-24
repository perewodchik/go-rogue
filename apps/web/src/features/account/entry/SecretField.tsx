import { useI18n } from '@tropa/i18n'
import { PasswordField } from '@tropa/ui'

export interface SecretFieldProps {
  name: string
  label: string
  /** Новый пароль браузер предложит придумать, старый подставит сам. */
  isNew?: boolean
  value: string
  onChange(value: string): void
  note?: string
  error: string | null
}
export function SecretField({ isNew, onChange, ...field }: SecretFieldProps) {
  const { t } = useI18n()
  return (
    <PasswordField
      {...field}
      autoComplete={isNew ? 'new-password' : 'current-password'}
      onChange={({ target }) => onChange(target.value)}
      show={t('Показать')}
      hide={t('Скрыть')}
    />
  )
}
