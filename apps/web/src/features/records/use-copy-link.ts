import { useI18n } from '@tropa/i18n'
import { useEffect, useRef, useState } from 'react'
import { findGame, getSaved, getUser, isOnline } from '../../model/index.ts'
import { fullAddress, gamePath } from '../../nav/index.ts'
import { copyText, isLocalSite } from '../../platform/index.ts'

const SHOWN = 1800
/** Копирует ссылку на партию и говорит, у кого она откроется. */
export function useCopyLink(id: string) {
  const { t } = useI18n()
  const [isCopied, setCopied] = useState(false)
  const [said, setSaid] = useState('')
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  const copy = async () => {
    const url = fullAddress(gamePath(id))
    const isDone = await copyText(url)
    setCopied(isDone)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setCopied(false), SHOWN)
    if (!isDone) setSaid(t('Браузер не дал скопировать. Адрес партии: {url}', { url }))
    else if (!isOnServer(id))
      setSaid(t('Ссылка скопирована. Она откроется только в этом браузере: запись хранится в нём.'))
    else if (isLocalSite())
      setSaid(t('Ссылка скопирована. Пока сайт открыт только на этом компьютере, другим она не откроется.'))
    else setSaid(t('Ссылка скопирована.'))
  }
  return { isCopied, said, copy }
}

/** Партии, которой нет в браузере, взяться кроме сервера неоткуда. */
function isOnServer(id: string): boolean {
  const kind = findGame(getSaved(), id)?.kind
  return isOnline() && (!kind || !!getUser() || kind === 'friend' || kind === 'guest')
}
