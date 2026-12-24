// Какую ссылку дать другу и откроется ли она у него.
import { useI18n } from '@tropa/i18n'
import { useEffect, useState } from 'react'
import { fullAddress, gamePath } from '../../nav/index.ts'
import { isHomeNetwork, isLocalSite, request } from '../../platform/index.ts'

interface Reach {
  /** nobody: ссылку откроет только этот компьютер. */
  who: 'all' | 'home' | 'nobody'
  url: string
}
let homeAddress: string | undefined
async function reachOf(id: string): Promise<Reach> {
  const url = fullAddress(gamePath(id))
  if (!isLocalSite()) return { url, who: isHomeNetwork() ? 'home' : 'all' }
  homeAddress ??= (await request('GET /api/info').catch(() => null))?.urls?.[0]
  return homeAddress ? { url: homeAddress + gamePath(id), who: 'home' } : { url, who: 'nobody' }
}

export function useInviteLink(id: string): { url: string; note: string; isBad: boolean } | null {
  const { t } = useI18n()
  const [reach, setReach] = useState<Reach | null>(null)
  useEffect(() => {
    let isGone = false
    void reachOf(id).then((found) => {
      if (!isGone) setReach(found)
    })
    return () => void (isGone = true)
  }, [id])
  if (!reach) return null
  const notes = {
    all: '',
    home: t('Ссылка работает у тех, кто в одной сети Wi-Fi с вами.'),
    nobody: t(
      'Эту ссылку откроет только ваш компьютер. Чтобы сыграть с другом по Wi-Fi, закройте окно сервера и запустите start-lan.cmd. Партия сохранится, а ссылка здесь поменяется сама.',
    ),
  }
  return { url: reach.url, note: notes[reach.who], isBad: reach.who === 'nobody' }
}
