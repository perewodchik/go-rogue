// Поиск соперника с вкладки: одно ожидание за раз.
import { useI18n } from '@tropa/i18n'
import { useCallback, useEffect, useRef, useState } from 'react'
import { create } from 'zustand'
import { open } from '../../../nav/index.ts'
import { isOnline, onOnline } from '../core/link.ts'
import { type MyGame, myGames } from '../core/lists.ts'
import { challenge, findPlayer, findRival, type Seek, type SeekTerms } from '../core/seek.ts'

/** Доска и темп живут, пока открыта страница. */
export const useTerms = create<SeekTerms>()(() => ({ n: 9, speed: 'rapid' }))

export interface Waiting {
  text: string
  since: number
}
export function useSeek() {
  const { t } = useI18n()
  const [waiting, setWaiting] = useState<Waiting | null>(null)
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
  const end = (text = '') => {
    seek.current = null
    setWaiting(null)
    setFlaw(text)
  }
  const wait = (started: Seek, text: string) => {
    if (isGone.current) return started.stop()
    seek.current = started
    setWaiting({ text, since: Date.now() })
    setFlaw('')
    started.go.then(
      (id) => {
        if (isGone.current) return
        end()
        open({ kind: 'live', id })
      },
      // null: передумали сами.
      (error: Error | null) => !isGone.current && end(error?.message),
    )
  }
  const call = async (rival: number | string, name: string) => {
    try {
      const id = typeof rival === 'number' ? rival : await findPlayer(rival)
      wait(await challenge(id, useTerms.getState()), t('Зовём {foe}', { foe: name }))
    } catch (error) {
      if (!isGone.current) setFlaw((error as Error).message || t('Не получилось'))
    }
  }
  return {
    waiting,
    flaw,
    find: () => wait(findRival(useTerms.getState()), t('Ищем соперника')),
    /** Зовёт бота по номеру или человека по нику. */
    call,
    stop: () => {
      seek.current?.stop()
      end()
    },
  }
}

/** Свои начатые партии на OGS. */
export function useMyGames(): MyGame[] {
  const [games, setGames] = useState<MyGame[]>([])
  const load = useCallback(() => void myGames().then(setGames, () => {}), [])
  useEffect(() => {
    if (isOnline()) load()
    return onOnline(load)
  }, [load])
  return games
}
