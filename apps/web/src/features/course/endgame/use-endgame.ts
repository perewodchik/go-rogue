// Доигрывание: у каждого хода известна потеря, на верный соперник отвечает лучшим.
import type { Point } from '@tropa/go'
import { useEffect, useMemo, useState } from 'react'
import { framesOf, nameOn } from '../positions.ts'
import { boardOf, type Position, SIZE } from './table.ts'

/** Соперник отвечает не мгновенно, чтобы ход было видно. */
const PAUSE = 600
interface Game {
  /** Сыгранные ходы с ответами, пас это прочерк. */
  moves: string
  /** Узел дерева. null: всё решено. */
  node: number | null
  /** Ход с потерей, который сейчас на доске. */
  slip?: { point: string; loss: number }
}
const START: Game = { moves: '', node: 0 }

export function useEndgame(position: Position) {
  const [game, setGame] = useState(START)
  const [reply, setReply] = useState<{ move: string; next: number | null }>()
  const [misses, setMisses] = useState(0)
  const setup = useMemo(() => boardOf(position), [position])
  const { moves, node, slip } = game
  const shown = slip ? `${moves} ${slip.point}` : moves
  const frames = useMemo(() => framesOf(setup, shown, SIZE), [setup, shown])
  useEffect(() => {
    if (!reply) return
    const timer = setTimeout(() => {
      setGame((now) => ({ moves: `${now.moves} ${reply.move || '-'}`, node: reply.next }))
      setReply(undefined)
    }, PAUSE)
    return () => clearTimeout(timer)
  }, [reply])

  const isMine = node !== null && !reply && !slip
  const canPlay = (point: string) => {
    if (!isMine) return false
    try {
      return !!framesOf(setup, `${moves} ${point}`, SIZE)
    } catch {
      return false
    }
  }
  const pick = (picked: Point) => {
    const point = nameOn(SIZE, picked)
    if (!canPlay(point)) return
    const { good, bad, other } = position.tree![node!]!
    const fine = good.find(([own]) => own === point)
    if (!fine) {
      setMisses(misses + 1)
      const loss = bad.find(([own]) => own === point)?.[1] ?? other
      return setGame({ ...game, slip: { point, loss } })
    }
    const [, answer, next] = fine
    const played = `${moves} ${point}`.trim()
    // Последний ход: отвечать уже незачем.
    if (next === null && !answer) return setGame({ moves: played, node: null })
    setGame({ ...game, moves: played })
    setReply({ move: answer, next })
  }
  return {
    ...{ setup, frames, slip, isMine, misses, canPlay, pick },
    isOver: node === null,
    isStart: !moves,
    hasPassed: isMine && moves.endsWith('-'),
    /** Убрать ход с потерей. */
    back: () => setGame({ moves, node }),
  }
}
