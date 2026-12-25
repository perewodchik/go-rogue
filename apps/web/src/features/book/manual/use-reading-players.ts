// Доски главы: у каждого рисунка своя. Стрелки листают ходы по очереди, а за последним ходом страницы.
import { useEffect, useRef, useState } from 'react'
import { MovePlayer } from '../player/MovePlayer.ts'
import { useMoveKeys } from '../player/use-move-keys.ts'
import type { Block } from './reading.ts'

interface Options {
  blocks: Block[]
  /** Доски на открытом развороте. Нет: страница идёт лентой, доски ждут нажатия. */
  isHere: ((block: number) => boolean) | undefined
  leaf: number
  onTurn(by: 1 | -1): void
}
export function useReadingPlayers({ blocks, isHere, leaf, onTurn }: Options) {
  const [players] = useState(() => blocks.map(({ diagram }) => (diagram ? new MovePlayer(diagram) : null)))
  const active = useRef<MovePlayer | null>(null)
  const here = players.filter((player, i): player is MovePlayer => !!player?.count && !!isHere?.(i))
  const pick = (by: 1 | -1): MovePlayer | null => {
    if (!isHere) return active.current
    const from = active.current ? here.indexOf(active.current) : -1
    const row =
      by > 0 ? here.slice(Math.max(0, from)) : here.slice(0, from < 0 ? undefined : from + 1).reverse()
    return (active.current = row.find((player) => player.canStep(by)) ?? null)
  }
  useMoveKeys(pick, isHere && onTurn)

  // Сами доски ничего не показывают: ходы идут, только когда человек попросил. Перелистнули: показ кончился.
  useEffect(
    () => () => {
      active.current = null
      players.forEach((player) => player?.stop())
    },
    [leaf, players],
  )

  const touch = (player: MovePlayer) => {
    for (const other of players) if (other !== player) other?.stop()
    active.current = player
  }
  return { players, touch }
}
