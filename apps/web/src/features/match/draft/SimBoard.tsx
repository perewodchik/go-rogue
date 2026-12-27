import { type BoardView, type Mark, wholeBoard } from '@tropa/board'
import type { Board, Color, Point } from '@tropa/go'
import { enclosedLand } from '@tropa/go'
import { type MouseEvent, type PointerEvent, useEffect, useState } from 'react'
import { PlainBoard } from '../../../table/index.ts'

export interface SimBoardProps {
  board: Board
  turn: Color
  last: Point | null
  hint: Point | null
  coords: boolean
  showLand: boolean
  canPlay: boolean
  className?: string
  onPlay?(point: Point): void
}

/** Живая интерактивная доска для симуляции партии. */
export function SimBoard(props: SimBoardProps) {
  const { board, turn, last, hint, coords, showLand, canPlay, className, onPlay } = props
  const [view, setView] = useState<BoardView | null>(null)
  useEffect(() => {
    if (!view) return
    view.setView(wholeBoard(board.size))
    const { black, white } = board.stones()
    view.setStones(black, white)
    const marks: Mark[] = []
    if (last) marks.push({ point: last, kind: 'last' })
    if (hint) marks.push({ point: hint, kind: 'good' })
    view.marks(marks)
    view.territory(showLand ? enclosedLand(board) : null)
  }, [view, board, last, hint, showLand])
  const onMove = (event: PointerEvent) => {
    if (!view || !canPlay || event.pointerType !== 'mouse') return
    const point = view.pick(event.clientX, event.clientY)
    view.ghost(point && !board.at(point) ? point : null, turn)
  }
  const onClick = (event: MouseEvent) => {
    if (!view || !canPlay || !onPlay) return
    const point = view.pick(event.clientX, event.clientY)
    if (point) onPlay(point)
  }
  return (
    <div
      className={className}
      data-can={canPlay || undefined}
      onPointerMove={onMove}
      onPointerLeave={() => view?.ghost(null)}
      onClick={onClick}
    >
      <PlainBoard ref={setView} coords={coords} pad={18} />
    </div>
  )
}
