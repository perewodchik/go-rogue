import { useI18n } from '@tropa/i18n'
import { type FormEvent, useRef, useState } from 'react'
import { chosenName, login, register } from '../../../model/index.ts'
import { go } from '../../../nav/index.ts'
import { type Flaw, flawOf, useFlaw } from './use-flaw.ts'

/** Набранное переживает смену языка. Пароль не запоминаем. */
export const draft = { isNew: false, login: '', name: '' }
type Name = 'login' | 'password'

/** Что человек набрал и что будет по кнопке. */
export function useEntry(isNew: boolean) {
  const { t } = useI18n()
  const form = useRef<HTMLFormElement>(null)
  const [name, setName] = useState(() => draft.name || chosenName())
  const [typed, setTyped] = useState(draft.login)
  const [password, setPassword] = useState('')
  const [isBusy, setBusy] = useState(false)
  const { setFlaw, clear, ...flaw } = useFlaw<Name>(form)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (isBusy) return
    const who = { login: typed.trim(), password }
    const wrong = check(isNew, who)
    if (wrong) return setFlaw({ ...wrong, text: t(wrong.text) })
    setBusy(true)
    setFlaw(null)
    try {
      await (isNew ? register({ ...who, name: name.trim() || who.login }) : login(who))
      Object.assign(draft, { login: '', name: '' })
      go({ screen: 'account' }, { replace: true })
    } catch (reason) {
      setBusy(false)
      setFlaw(flawOf(reason))
    }
  }
  return {
    form,
    submit,
    isBusy,
    flaw,
    name,
    changeName: (value: string) => setName((draft.name = value)),
    login: typed,
    changeLogin(value: string) {
      clear('login')
      setTyped((draft.login = value))
    },
    password,
    changePassword(value: string) {
      clear('password')
      setPassword(value)
    },
  }
}

/** Что видно и без сервера. */
function check(isNew: boolean, { login, password }: Record<Name, string>): Flaw<Name> | null {
  if (!login) return { field: 'login', text: 'Впишите логин.' }
  if (isNew && login.length < 3) return { field: 'login', text: 'Нужно хотя бы 3 знака.' }
  if (!password) return { field: 'password', text: 'Впишите пароль.' }
  if (isNew && password.length < 8) return { field: 'password', text: 'Нужно хотя бы 8 знаков.' }
  return null
}
