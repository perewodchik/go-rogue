// Доски главы: у каждого рисунка своя. Стрелки листают ходы по очереди, а за последним ходом страницы.
import { useEffect, useRef, useState } from 'react'
import { prefersCalm } from '../../../platform/index.ts'
import { MovePlayer } from '../player/MovePlayer.ts'
import { useMoveKeys } from '../player/use-move-keys.ts'
import type { Block } from './reading.ts'

/** Сначала разворот раскрывается, потом доски показывают ходы: одна, за ней другая. */
const FIRST_PAUSE = 1100
const PAUSE = 700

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
  const seen = useRef(new Set<number>())
  const here = players.filter((player, i): player is MovePlayer => !!player?.count && !!isHere?.(i))
  const pick = (by: 1 | -1): MovePlayer | null => {
    if (!isHere) return active.current
    const from = active.current ? here.indexOf(active.current) : -1
    const row =
      by > 0 ? here.slice(Math.max(0, from)) : here.slice(0, from < 0 ? undefined : from + 1).reverse()
    return (active.current = row.find((player) => player.canStep(by)) ?? null)
  }
  useMoveKeys(pick, isHere && onTurn)

  const now = useRef(here)
  useEffect(() => {
    now.current = here
  })
  const isOpen = !!isHere
  useEffect(() => {
    active.current = null
    const list = now.current
    let isLeft = false
    const show = async () => {
      for (const [i, player] of list.entries()) {
        await player.play(i ? PAUSE : FIRST_PAUSE)
        // Остановили посередине или взялись за другую доску: дальше человек смотрит сам.
        if (isLeft || active.current || player.at < player.count) return
      }
    }
    if (isOpen && !seen.current.has(leaf) && !prefersCalm()) void show()
    if (isOpen && list.length) seen.current.add(leaf)
    return () => {
      isLeft = true
      list.forEach((player) => player.stop())
    }
  }, [leaf, isOpen])
  useEffect(() => () => players.forEach((player) => player?.stop()), [players])

  const touch = (player: MovePlayer) => {
    for (const other of players) if (other !== player) other?.stop()
    active.current = player
  }
  return { players, touch }
}
