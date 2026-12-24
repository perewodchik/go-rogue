// Следит за приглашением: друг сел за доску, и мы садимся тоже.
// Отменили с другого устройства: форма вернётся.
import type { GameView } from '@tropa/protocol'
import { useEffect, useState } from 'react'
import { knock } from '../../../model/index.ts'
import { openGame } from '../../../nav/index.ts'
import { listen, request } from '../../../platform/index.ts'
import { setInvite, useInvite } from './choice.ts'

/** Возвращает false, пока неизвестно, ждёт ли ещё старое приглашение. */
export function useInviteWatch(reload: () => void): boolean {
  const id = useInvite((state) => state.invite?.id)
  const [isChecked, setChecked] = useState(!id)
  useEffect(() => {
    if (isChecked || !id) return
    let isGone = false
    const answer = (phase?: string) => {
      if (isGone) return
      if (phase !== 'wait') setInvite(null)
      setChecked(true)
    }
    request('GET /api/games/:id', undefined, { id }).then(
      ({ game }) => answer(game?.phase),
      () => answer(),
    )
    return () => void (isGone = true)
  }, [id, isChecked])
  useEffect(() => {
    if (!isChecked || !id) return
    return listen<GameView>('GET /api/games/:id/events', id, ({ phase }) => {
      if (phase === 'play') {
        setInvite(null)
        knock()
        openGame(id)
      } else if (phase === 'end') {
        setInvite(null)
        reload()
      }
    })
  }, [id, isChecked, reload])
  return isChecked
}
