// Позицию доигрывают: на каждый ход соперник отвечает по дереву, которое посчитал перебор.
import { lifeAnswer, type LifeTurn } from '@tropa/content'
import type { Point } from '@tropa/go'
import { useEffect, useMemo, useState } from 'react'
import { framesOf, nameOf, turnAfter } from '../positions.ts'
import type { Prove } from './lesson.ts'
import { canPlay as isLegal } from '../corners/line.ts'
import { boardOf, movesOn, pointBack, positionOf } from './shape.ts'

/** Соперник отвечает не мгновенно, чтобы ход было видно. */
const PAUSE = 700
/**
 * idler: ход потратили там, где он не нужен.
 * needed: сказали «не надо», а ход нужен.
 */
export type Outcome = 'play' | 'won' | 'lost' | 'idler' | 'needed'
interface Reply {
  move?: string
  next: number
  outcome: Outcome
}
const START = { moves: '', node: 0, outcome: 'play' as Outcome }

/** Доска и дерево ответов к ней. Дерево посчитано на неповёрнутой доске. */
interface Table {
  setup: string
  /** Нет: ход здесь не нужен. */
  turns: LifeTurn[] | undefined
  /** Пункт с доски ученика в дерево и обратно, ходом с координатами. */
  toTree(point: Point): Point
  toBoard(point: Point): string
}
export function usePlay(task: Prove) {
  const setup = useMemo(() => boardOf(task, task.side), [task])
  return useTree({
    setup,
    turns: positionOf(task).turns,
    toTree: (point) => pointBack(task, point),
    toBoard: (point) => movesOn(task, point),
  })
}

export function useTree({ setup, turns, toTree, toBoard }: Table) {
  const [game, setGame] = useState(START)
  const [reply, setReply] = useState<Reply | null>(null)
  const [misses, setMisses] = useState(0)
  const { moves, node, outcome } = game
  useEffect(() => {
    if (!reply) return
    const timer = setTimeout(() => {
      const { move, next, outcome } = reply
      setGame((now) => ({
        moves: move || outcome === 'play' ? `${now.moves} ${move ?? '-'}` : now.moves,
        node: next,
        outcome,
      }))
      setReply(null)
    }, PAUSE)
    return () => clearTimeout(timer)
  }, [reply])

  const isMine = outcome === 'play' && !reply
  const canPlay = (name: string) => isMine && isLegal(`${setup} ${moves}`, name)
  const pick = (picked: string) => {
    const name = nameOf(picked as Point)
    if (!canPlay(name)) return
    if (!turns) {
      setMisses(misses + 1)
      return setGame({ moves: name, node, outcome: 'idler' })
    }
    const answer = lifeAnswer(turns[node]!, toTree(picked as Point))
    if (!answer.good) setMisses(misses + 1)
    setGame({ ...game, moves: `${moves} ${name}`.trim() })
    setReply({
      ...(answer.reply && { move: toBoard(answer.reply) }),
      next: answer.next ?? node,
      outcome: !answer.end ? 'play' : answer.good ? 'won' : 'lost',
    })
  }
  const pass = () => {
    if (!isMine) return
    if (turns) setMisses(misses + 1)
    setGame({ ...game, outcome: turns ? 'needed' : 'won' })
  }
  return {
    ...{ setup, moves, outcome, isMine, canPlay, pick, pass },
    isClean: misses === 0,
    isStart: !moves,
    frames: useMemo(() => framesOf(setup, moves), [setup, moves]),
    color: turnAfter(setup),
    again: () => setGame(START),
  }
}
