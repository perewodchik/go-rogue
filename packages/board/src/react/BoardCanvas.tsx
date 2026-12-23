import { type Ref, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { type BoardOptions, BoardView } from '../view/BoardView.ts'

export interface BoardCanvasProps extends BoardOptions {
  /** Доска, на которой можно ставить камни. Нет, пока место не появилось на странице. */
  ref?: Ref<BoardView | null>
  className?: string
}

/** Доска без сцены: в книге, в приглашении, рядом с чужой партией. Размер берёт у своего места. */
export function BoardCanvas({ ref, className, ...options }: BoardCanvasProps) {
  const place = useRef<HTMLDivElement>(null)
  const first = useRef(options)
  const [view, setView] = useState<BoardView | null>(null)
  useEffect(() => {
    const board = new BoardView(place.current!, first.current)
    setView(board)
    return () => board.destroy()
  }, [])
  useImperativeHandle(ref, () => view, [view])
  const { board, stones, coords } = options
  useEffect(() => view?.setLook({ board, stones, coords }), [view, board, stones, coords])
  return <div ref={place} className={className} style={{ position: 'absolute' }} />
}
