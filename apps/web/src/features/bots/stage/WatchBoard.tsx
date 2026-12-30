import type { BoardView } from '@tropa/board'
import type { Move } from '@tropa/go'
import { useI18n } from '@tropa/i18n'
import { useEffect, useRef, useState } from 'react'
import { PlainBoard, StudyButton, studyOf } from '../../../table/index.ts'
import { boardAfter, KOMI, packMoves } from '../core/moves.ts'
import styles from './Stage.module.css'

/** Доска, на которую только смотрят. На один ход вперёд камень падает, остальное появляется сразу. */
export function WatchBoard({ moves, size }: { moves: readonly Move[]; size: number }) {
  const { t } = useI18n()
  const [view, setView] = useState<BoardView | null>(null)
  const shown = useRef<{ view: BoardView | null; text: string }>({ view: null, text: '' })
  const text = packMoves(moves)
  useEffect(() => {
    if (!view) return
    const before = shown.current
    shown.current = { view, text }
    const last = moves.at(-1)
    const isNext = before.view === view && moves.length > 0 && packMoves(moves.slice(0, -1)) === before.text
    view.marks()
    if (isNext && last?.point) {
      const { captured } = playLast(moves, size)
      void view.place(last.point, last.color)
      if (captured.length) void view.remove(captured)
      return
    }
    const { black, white } = boardAfter(moves, size).stones()
    view.setStones(black, white)
    if (last?.point) view.marks([{ point: last.point, kind: 'last' }])
    // Следим за строкой: сам список ходов на каждой перерисовке новый.
  }, [view, text])
  const study = () =>
    studyOf({
      ...{ title: t('Партия'), moves, komi: KOMI, help: 'full' },
      setup: { size, black: [], white: [] },
    })
  return (
    <div className={styles['board']}>
      <PlainBoard ref={setView} className={styles['canvas']} coords />
      <StudyButton study={study} />
    </div>
  )
}

function playLast(moves: readonly Move[], size: number) {
  const result = boardAfter(moves, size, moves.length - 1).play(moves.at(-1)!)
  return result.ok ? result : { captured: [] }
}
