// Чужие партии, которые идут сейчас. Одну показываем живой доской.
import type { Board, Point } from '@tropa/go'
import { useEffect, useState } from 'react'
import { isOnline, onOnline } from '../core/link.ts'
import { liveGames } from '../core/lists.ts'
import { OgsGame } from '../core/OgsGame.ts'
import type { GameData, LiveGame } from '../core/types.ts'

export interface Featured {
  id: number
  players: GameData['players']
  board: Board
  last: Point | null
}
const EVERY = 20_000
/** Сколько законченная партия ещё стоит на доске. */
const LINGER = 6000

export function useLiveGames() {
  /** null: списка ещё нет. */
  const [games, setGames] = useState<LiveGame[] | null>(null)
  const [featuredId, setFeaturedId] = useState<number | null>(null)
  useEffect(() => {
    let isGone = false
    const load = async () => {
      if (!isOnline() || document.hidden) return
      const list = await liveGames().catch(() => null)
      if (isGone || !list) return
      setGames(list)
      // Маленькая доска на карточке читается лучше.
      const best = list.find(({ width }) => width < 19) ?? list[0]
      if (best) setFeaturedId((id) => id ?? best.id)
    }
    void load()
    const timer = setInterval(() => void load(), EVERY)
    const off = onOnline(() => void load())
    return () => {
      isGone = true
      clearInterval(timer)
      off()
    }
    // Партия на доске кончилась: берём свежий список.
  }, [featuredId === null])
  return { games, featuredId, featured: useFeatured(featuredId, () => setFeaturedId(null)) }
}

function useFeatured(id: number | null, onOver: () => void): Featured | null {
  const [featured, setFeatured] = useState<Featured | null>(null)
  useEffect(() => {
    if (id === null) return
    let timer: ReturnType<typeof setTimeout> | undefined
    const paint = () => {
      const { data, moves } = game.shot!
      setFeatured({ id, players: data.players, board: game.board(), last: moves.at(-1)?.point ?? null })
    }
    const game = new OgsGame(id, {
      onData: paint,
      onMove: paint,
      onPhase: () => {
        if (game.shot?.phase === 'finished') timer = setTimeout(onOver, LINGER)
      },
    })
    return () => {
      clearTimeout(timer)
      game.close()
    }
  }, [id])
  return featured
}
