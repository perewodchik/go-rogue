import { BoardCanvas, type BoardView } from '@tropa/board'
import type { Ref } from 'react'
import { knock, useSettings } from '../model/index.ts'
import { prefersCalm } from '../platform/index.ts'

export interface PlainBoardProps {
  ref?: Ref<BoardView>
  className?: string
  coords?: boolean
  /** Без торца и тени: место занимает одна верхняя плоскость. */
  flat?: boolean
  /** Сколько тени и дерева видно за краем доски. */
  pad?: number
}
/** Доска без сцены, с деревом и камнями из настроек человека. */
export function PlainBoard({ coords = false, ...place }: PlainBoardProps) {
  const { board, stones } = useSettings()
  return (
    <BoardCanvas
      {...place}
      board={board}
      stones={stones}
      coords={coords}
      calm={prefersCalm}
      onKnock={knock}
    />
  )
}
