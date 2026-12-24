// История с сервера: приходит по 30 партий, следующие по кнопке.
import type { HistoryItem, HistoryKind, HistoryPage } from '@tropa/protocol'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useAccount } from '../../../model/index.ts'
import { request } from '../../../platform/index.ts'

export interface History {
  items: HistoryItem[]
  more: boolean
  /** Сколько партий каждого вида. null: сервер ещё не ответил. */
  counts: HistoryPage['kinds'] | null
  /** Сервер не ответил, показываем своё. */
  isLost: boolean
}
const EMPTY: History = { items: [], more: false, counts: null, isLost: false }

export function useHistory(kind?: HistoryKind) {
  const isReady = useAccount((account) => account.server === 'on')
  const login = useAccount((account) => account.user?.login)
  const [history, setHistory] = useState(EMPTY)
  /** Ответ на прежний вопрос не нужен. */
  const asked = useRef(0)
  const isBusy = useRef(false)

  const load = useCallback(
    async (before?: number) => {
      const question = ++asked.current
      isBusy.current = true
      const page = await request('GET /api/history', undefined, { query: { kind, before } }).catch(() => null)
      if (question !== asked.current) return
      isBusy.current = false
      setHistory((old) =>
        page
          ? {
              items: before ? [...old.items, ...page.items] : page.items,
              more: page.more,
              counts: page.kinds,
              isLost: false,
            }
          : { ...old, isLost: true },
      )
    },
    [kind],
  )
  useEffect(() => {
    setHistory(({ counts }) => ({ ...EMPTY, counts }))
    if (isReady) void load()
    return () => void asked.current++
  }, [isReady, login, load])

  const loadMore = () => {
    if (!isBusy.current) void load(history.items.at(-1)?.at)
  }
  return { ...history, load, loadMore }
}
