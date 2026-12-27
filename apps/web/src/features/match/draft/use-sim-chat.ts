import { useEffect, useRef, useState } from 'react'
import type { Letter, StageChat } from '../../../table/index.ts'

const nowTime = () => new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
let count = 0
const letter = (author: string, text: string, isMine = false): Letter => ({
  id: ++count,
  isMine,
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

/** Переписка с выдуманным соперником: здоровается и что-нибудь пишет раз в несколько ходов. */
export function useSimChat(foe: string | null, moves: number): StageChat | null {
  const [letters, setLetters] = useState<Letter[]>(() =>
    foe ? [letter(foe, 'Приятной партии! Удачной игры.')] : [],
  )
  const start = useRef(moves)
  useEffect(() => {
    // Партия расставлена не сразу: считаем с первого показанного хода.
    if (!start.current) start.current = moves
    const played = moves - start.current
    if (!foe || played <= 0 || played % EVERY) return
    const reply = letter(foe, REPLIES[(played / EVERY - 1) % REPLIES.length]!)
    setLetters((old) => [...old, reply])
  }, [moves, foe])
  return foe ? { letters, send: (text) => setLetters((old) => [...old, letter('Вы', text, true)]) } : null
}
