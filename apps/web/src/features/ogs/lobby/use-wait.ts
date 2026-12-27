// Ожидание соперника: одно на всю страницу. Ушли со страницы, и заявка снимается.
import { useEffect, useRef, useState } from 'react'
import { open } from '../../../nav/index.ts'
import type { Seek } from '../core/seek.ts'
import { flawText } from './words.ts'

export interface Waiting {
  text: string
  since: number
}
export interface Wait {
  waiting: Waiting | null
  /** Отправляем заявку, ответа ещё нет. */
  isBusy: boolean
  flaw: string
  /** ask возвращает null, если ждать за доской не нужно. */
  start(text: string, ask: () => Promise<Seek | null> | Seek): Promise<boolean>
  stop(): void
}
export function useWait(): Wait {
  const [waiting, setWaiting] = useState<Waiting | null>(null)
  const [isBusy, setBusy] = useState(false)
  const [flaw, setFlaw] = useState('')
  const seek = useRef<Seek | null>(null)
  const isGone = useRef(false)
  useEffect(() => {
    isGone.current = false
    return () => {
      isGone.current = true
      seek.current?.stop()
    }
  }, [])
  const end = (error?: unknown) => {
    if (isGone.current) return
    seek.current = null
    setWaiting(null)
    // null: передумали сами.
    setFlaw(error ? flawText(error) : '')
  }
  const start: Wait['start'] = async (text, ask) => {
    setBusy(true)
    setFlaw('')
    try {
      const started = await ask()
      if (!started) return true
      if (isGone.current) {
        started.go.catch(() => {})
        started.stop()
        return true
      }
      seek.current = started
      setWaiting({ text, since: Date.now() })
      started.go.then((id) => {
        if (isGone.current) return
        end()
        open({ kind: 'live', id })
      }, end)
      return true
    } catch (error) {
      end(error)
      return false
    } finally {
      if (!isGone.current) setBusy(false)
    }
  }
  const stop = () => {
    seek.current?.stop()
    end()
  }
  return { waiting, isBusy, flaw, start, stop }
}
