// Чужие партии сильных игроков: зайти и посмотреть.
import { useI18n } from '@tropa/i18n'
import { StoneDot } from '@tropa/ui'
import { useEffect, useState } from 'react'
import { rankText } from '../../../model/index.ts'
import { open } from '../../../nav/index.ts'
import { isOnline, onOnline } from '../core/link.ts'
import { liveGames } from '../core/lists.ts'
import type { LiveGame } from '../core/types.ts'
import styles from './Watch.module.css'

const MOST = 6
const EVERY = 30_000

function useGames(): LiveGame[] {
  const [games, setGames] = useState<LiveGame[]>([])
  useEffect(() => {
    let isGone = false
    const load = async () => {
      if (!isOnline() || document.hidden) return
      const list = await liveGames().catch(() => null)
      if (list && !isGone) setGames(list.slice(0, MOST))
    }
    void load()
    const timer = setInterval(() => void load(), EVERY)
    const off = onOnline(() => void load())
    return () => {
      isGone = true
      clearInterval(timer)
      off()
    }
  }, [])
  return games
}

export function Watch() {
  const { t } = useI18n()
  const games = useGames()
  if (!games.length) return null
  return (
    <section className={styles['watch']} aria-label={t('Посмотреть чужую партию')}>
      <h2>{t('Сейчас играют сильные')}</h2>
      <ul>
        {games.map(({ id, black, white, width, move_number: k }) => (
          <li key={id}>
            <button type="button" onClick={() => open({ kind: 'live', id })}>
              {[['B', black] as const, ['W', white] as const].map(([color, { username, rank }]) => (
                <span key={color}>
                  <StoneDot color={color} />
                  <b>{username}</b>
                  <small>{rankText(rank)}</small>
                </span>
              ))}
              <em>{`${width}×${width}, ${t('ход {k}', { k })}`}</em>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
