import { useEffect, useRef, useState } from 'react'
import type { Match, PlayCard } from '../match.ts'

/** О чём просят соперника на OGS и Fox: без его согласия этого не сделать. */
export type RequestKind = 'undo' | 'count' | 'draw'
const ANSWER_IN = 1500
const ASKED: Record<RequestKind, string> = {
  undo: 'Просим вернуть ход. Ждём ответа…',
  count: 'Предложили посчитать. Ждём ответа…',
  draw: 'Предложили ничью. Ждём ответа…',
}

/** Соперник отвечает сам: ход вернуть и посчитать согласен, на ничью нет. */
export function useRequests(match: Match, card: PlayCard | null) {
  const [asked, setAsked] = useState<RequestKind | null>(null)
  const [answer, setAnswer] = useState('')
  const timer = useRef(0)
  const moves = card?.moves
  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(() => {
    clearTimeout(timer.current)
    setAsked(null)
    setAnswer('')
  }, [moves])
  const reply = (kind: RequestKind) => {
    setAsked(null)
    if (kind === 'undo') return match.press('sand')
    if (kind === 'draw') return setAnswer('Соперник отказался от ничьей. Ваш ход.')
    match.interrupt(() => void (match.game.board.grid.passes = 2))
  }
  const ask = (kind: RequestKind) => {
    setAsked(kind)
    setAnswer('')
    timer.current = window.setTimeout(() => reply(kind), ANSWER_IN)
  }
  return { ask, isAsking: !!asked, words: asked ? ASKED[asked] : answer }
}
