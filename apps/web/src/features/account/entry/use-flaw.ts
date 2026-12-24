// Ошибка формы: стоит у своего поля, и курсор встаёт туда же. Начали исправлять: ошибка уходит.
import { type RefObject, useEffect, useState } from 'react'
import { errorText, ServerError } from '../../../platform/index.ts'

export interface Flaw<Name extends string> {
  /** Пустое: ошибка общая, стоит над кнопкой. */
  field: Name | ''
  text: string
}
const LOGIN = ['login_form', 'login_taken']
const PASSWORD = ['password_short', 'password_long', 'password_weak', 'password_bad', 'login_bad']

/** К какому полю относится отказ сервера. */
export function flawOf(reason: unknown): Flaw<'login' | 'password'> {
  const code = reason instanceof ServerError ? reason.code : ''
  const field = LOGIN.includes(code) ? 'login' : PASSWORD.includes(code) ? 'password' : ''
  return { field, text: errorText(reason) }
}

export function useFlaw<Name extends string>(form: RefObject<HTMLElement | null>) {
  const [flaw, setFlaw] = useState<Flaw<Name> | null>(null)
  useEffect(() => {
    if (flaw?.field) form.current?.querySelector<HTMLInputElement>(`[name="${flaw.field}"]`)?.focus()
  }, [flaw, form])
  return {
    setFlaw,
    /** Текст для поля. */
    at: (field: Name): string | null => (flaw?.field === field ? flaw.text : null),
    common: flaw && !flaw.field ? flaw.text : null,
    clear(field: Name) {
      if (flaw?.field === field) setFlaw(null)
    },
  }
}
