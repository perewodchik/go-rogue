import type { GameView } from '@tropa/protocol'
import { useEffect, useState } from 'react'
import { seatName } from '../../../model/index.ts'

/** Столько сообщение висит под кнопкой «Чат». Счётчик на кнопке остаётся, пока чат не откроют. */
const SHOWN_FOR = 9000

export interface Letters {
  unread: number
  fresh: { from: string; text: string } | null
}
/** Что соперник написал, пока чат закрыт. */
export function useLetters({ talk, you, players }: GameView, isOpen: boolean): Letters {
  const [seen, setSeen] = useState(talk.length)
  const [hidden, setHidden] = useState(talk.length)
  const count = talk.length
  useEffect(() => {
    if (isOpen) {
      setSeen(count)
      setHidden(count)
      return
    }
    const timer = setTimeout(() => setHidden(count), SHOWN_FOR)
    return () => clearTimeout(timer)
  }, [count, isOpen])
  const isFoes = ({ c }: { c: string }) => !!you && c !== you
  const last = talk.slice(hidden).findLast(isFoes)
  return {
    unread: isOpen ? 0 : talk.slice(seen).filter(isFoes).length,
    fresh: last ? { from: seatName(players[last.c]), text: last.t } : null,
  }
}
