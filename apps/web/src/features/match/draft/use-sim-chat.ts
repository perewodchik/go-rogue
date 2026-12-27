import { useEffect, useRef, useState } from 'react'

export interface ChatMsg {
  id: number
  from: 'me' | 'foe'
  author: string
  text: string
  at: string
}
export interface Chat {
  messages: readonly ChatMsg[]
  unread: number
  /** Только что пришло, а переписки не видно. */
  toast: ChatMsg | null
  send(text: string): void
}

const nowTime = () => new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
let count = 0
const letter = (from: ChatMsg['from'], author: string, text: string): ChatMsg => ({
  id: ++count,
  from,
  author,
  text,
  at: nowTime(),
})

const REPLIES = [
  'Хороший ход!',
  'Интересный вариант в этом углу.',
  'Подумаю секунду…',
  'Упорная партия получается!',
]
const EVERY = 4
const TOAST_FOR = 6000

/** Переписка с выдуманным соперником: здоровается и что-нибудь пишет раз в несколько ходов. */
export function useSimChat(
  foe: string | null,
  { isSeen, hears }: { isSeen: boolean; /** Сообщения соперника не выключены. */ hears: boolean },
  moves: number,
): Chat {
  const [messages, setMessages] = useState<ChatMsg[]>(() =>
    foe ? [letter('foe', foe, 'Приятной партии! Удачной игры.')] : [],
  )
  const [unread, setUnread] = useState(messages.length)
  const [toast, setToast] = useState<ChatMsg | null>(null)
  const start = useRef(moves)
  const seen = useRef(isSeen)
  useEffect(() => {
    seen.current = isSeen
    if (!isSeen) return
    setUnread(0)
    setToast(null)
  }, [isSeen])
  useEffect(() => {
    // Партия расставлена не сразу: считаем с первого показанного хода.
    if (!start.current) start.current = moves
    const played = moves - start.current
    if (!foe || played <= 0 || played % EVERY) return
    const message = letter('foe', foe, REPLIES[(played / EVERY - 1) % REPLIES.length]!)
    setMessages((old) => [...old, message])
    if (seen.current) return
    setUnread((old) => old + 1)
    setToast(message)
  }, [moves, foe])
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), TOAST_FOR)
    return () => clearTimeout(timer)
  }, [toast])
  const send = (text: string) => setMessages((old) => [...old, letter('me', 'Вы', text)])
  if (!hears) return { messages: messages.filter(({ from }) => from === 'me'), unread: 0, toast: null, send }
  return { messages, unread, toast, send }
}
