import { useI18n } from '@tropa/i18n'
import { useEffect, useRef, useState } from 'react'
import { findGame, getSaved, getUser, isOnline } from '../../model/index.ts'
import { fullAddress, gamePath } from '../../nav/index.ts'
import { copyText, isLocalSite } from '../../platform/index.ts'

/** Сколько висит сообщение. */
const SHOWN = 3000
/** Копирует ссылку на партию и ненадолго говорит, у кого она откроется. */
export function useCopyLink(id: string) {
  const { t } = useI18n()
  /** Сообщение поверх страницы, само исчезает. */
  const [toast, setToast] = useState('')
  /** Не скопировалось: адрес остаётся на листе, его берут рукой. */
  const [failure, setFailure] = useState('')
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  const success = () => {
    if (!isOnServer(id))
      return t('Ссылка скопирована. Она откроется только в этом браузере: запись хранится в нём.')
    return isLocalSite()
      ? t('Ссылка скопирована. Пока сайт открыт только на этом компьютере, другим она не откроется.')
      : t('Ссылка скопирована.')
  }
  const copy = async () => {
    const url = fullAddress(gamePath(id))
    const isDone = await copyText(url)
    clearTimeout(timer.current)
    setToast(isDone ? success() : '')
    setFailure(isDone ? '' : t('Браузер не дал скопировать. Адрес партии: {url}', { url }))
    timer.current = setTimeout(() => setToast(''), SHOWN)
  }
  return { toast, failure, copy }
}

/** Партии, которой нет в браузере, взяться кроме сервера неоткуда. */
function isOnServer(id: string): boolean {
  const kind = findGame(getSaved(), id)?.kind
  return isOnline() && (!kind || !!getUser() || kind === 'friend' || kind === 'guest')
}
