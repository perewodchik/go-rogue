import { useEffect, useState } from 'react'
import type { Letter, StageChat } from './types.ts'

const TOAST_FOR = 7000

/** Переписка вместе с тем, что в ней ещё не прочли. */
export interface Chat extends StageChat {
  unread: number
  /** Только что пришло, а переписки не видно. */
  toast: Letter | null
}
interface LettersFrom {
  isSeen: boolean
  /** Сообщения соперника не выключены. */
  hears: boolean
}
export function useLetters(chat: StageChat | null, { isSeen, hears }: LettersFrom): Chat | null {
  const letters = (chat?.letters ?? []).filter(({ isMine }) => hears || isMine)
  const theirs = letters.filter(({ isMine }) => !isMine)
  const count = theirs.length
  const [seen, setSeen] = useState(count)
  const [hidden, setHidden] = useState(count)
  useEffect(() => {
    if (isSeen) {
      setSeen(count)
      setHidden(count)
      return
    }
    const timer = setTimeout(() => setHidden(count), TOAST_FOR)
    return () => clearTimeout(timer)
  }, [count, isSeen])
  if (!chat) return null
  return {
    letters,
    send: chat.send,
    unread: isSeen ? 0 : Math.max(0, count - seen),
    toast: !isSeen && count > hidden ? theirs.at(-1)! : null,
  }
}
