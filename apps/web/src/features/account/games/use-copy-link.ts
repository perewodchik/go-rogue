import { useI18n } from '@tropa/i18n'
import { useEffect, useRef, useState } from 'react'
import { getUser, isOnline } from '../../../model/index.ts'
import { fullAddress, gamePath } from '../../../nav/index.ts'
import { copyText, isLocalSite } from '../../../platform/index.ts'
import type { GameEntry } from './entry.ts'

const SHOWN = 1800
/** Копирует ссылку на партию и говорит, у кого она откроется. */
export function useCopyLink() {
  const { t } = useI18n()
  const [copied, setCopied] = useState<string | null>(null)
  const [said, setSaid] = useState('')
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  const copy = async (game: GameEntry) => {
    const isOnServer = isOnline() && (!!getUser() || game.kind === 'friend' || game.kind === 'guest')
    const isCopied = await copyText(fullAddress(gamePath(game.id)))
    setCopied(isCopied ? game.id : null)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setCopied(null), SHOWN)
    if (!isCopied)
      setSaid(t('Браузер не дал скопировать. Адрес партии: {url}', { url: fullAddress(gamePath(game.id)) }))
    else if (!isOnServer)
      setSaid(t('Ссылка скопирована. Она откроется только в этом браузере: запись хранится в нём.'))
    else if (isLocalSite())
      setSaid(t('Ссылка скопирована. Пока сайт открыт только на этом компьютере, другим она не откроется.'))
    else setSaid(t('Ссылка скопирована.'))
  }
  return { copied, said, copy }
}
