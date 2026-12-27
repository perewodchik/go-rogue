import { useEffect, useRef, useState } from 'react'
import type { SimMode, SimScenario } from './scenarios.ts'
import { foeInfo } from './SimOnline.tsx'
import type { ChatMsg } from './SimSidebar.tsx'

const STACKED_QUERY = '(max-width: 900px), (max-aspect-ratio: 1/1)'
/** Узкие и квадратные окна используют вертикальную раскладку без наложений. */
export function useIsStacked(): boolean {
  const [stacked, setStacked] = useState(() => matchMedia(STACKED_QUERY).matches)
  useEffect(() => {
    const query = matchMedia(STACKED_QUERY)
    const update = () => setStacked(query.matches)
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])
  return stacked
}

const nowTime = () => new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })

const REPLIES = [
  'Хороший ход!',
  'Интересный вариант в этом углу.',
  'Подумаю секунду…',
  'Упорная партия получается!',
]

/** Имитация чата с реальным соперником (OGS / Fox / По ссылке) с пометкой непрочитанных сообщений. */
export function useSimChat(mode: SimMode, scenario: SimScenario, sidebarOpen: boolean, moves: number) {
  const foe = foeInfo(mode, scenario).name || 'Соперник'
  const [messages, setMessages] = useState<ChatMsg[]>(() => [
    { id: 1, from: 'foe', author: foe, text: 'Приятной партии! Удачной игры.', at: nowTime() },
  ])
  const [unread, setUnread] = useState(mode === 'bot' ? 0 : 1)
  const [toast, setToast] = useState<ChatMsg | null>(null)
  const startMoves = useRef(moves)

  useEffect(() => {
    const fresh: ChatMsg = {
      id: Date.now(),
      from: 'foe',
      author: foe,
      text: mode === 'fox' ? '你好! Хорошей партии.' : 'Приятной партии! Удачной игры.',
      at: nowTime(),
    }
    setMessages([fresh])
    setUnread(mode === 'bot' ? 0 : 1)
    setToast(null)
    startMoves.current = moves
  }, [mode, foe])

  useEffect(() => {
    if (sidebarOpen) {
      setUnread(0)
      setToast(null)
    }
  }, [sidebarOpen])

  // После нового хода соперника в онлайн-режиме присылаем короткую реплику в чат, чтобы проверить бейдж.
  useEffect(() => {
    if (mode === 'bot' || moves <= startMoves.current || (moves - startMoves.current) % 2 !== 0) return
    const text = REPLIES[((moves - startMoves.current) / 2 - 1) % REPLIES.length]!
    const msg: ChatMsg = { id: Date.now(), from: 'foe', author: foe, text, at: nowTime() }
    setMessages((old) => [...old, msg])
    if (!sidebarOpen) {
      setUnread((n) => n + 1)
      setToast(msg)
    }
  }, [moves, mode, foe, sidebarOpen])

  const send = (text: string) => {
    const mine: ChatMsg = { id: Date.now(), from: 'me', author: 'Вы', text, at: nowTime() }
    setMessages((old) => [...old, mine])
  }
  return { messages, unread, toast, send }
}
