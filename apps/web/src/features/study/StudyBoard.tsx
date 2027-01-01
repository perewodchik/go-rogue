import { type BoardView, wholeBoard } from '@tropa/board'
import type { Point } from '@tropa/go'
import { useI18n } from '@tropa/i18n'
import { type KeyboardEvent, type PointerEvent, useEffect, useMemo, useRef, useState } from 'react'
import { useSettings } from '../../model/index.ts'
import { PlainBoard, pointText } from '../../table/index.ts'
import { useStudyOptions } from './options.ts'
import { apart, bestMarks, enclosedAt, landOf, marksAt, moveCursor } from './picture.ts'
import type { StudySession } from './session.ts'
import styles from './StudyBody.module.css'
import { ROOT, twigAt } from './tree.ts'

const ARROWS: Record<string, readonly [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
}
/** Сколько прокрутки колеса это один ход: тачпад шлёт много мелких. */
const NOTCH = 60

/** Камни на доске. Соседний ход вперёд ложится рукой, остальные встают сразу. */
function useStones(view: BoardView | null, session: StudySession): void {
  const tree = session.use((state) => state.tree)
  const at = session.use((state) => state.at)
  const shown = useRef<{ view: BoardView; at: number } | null>(null)
  useEffect(() => {
    if (!view) return
    const before = shown.current
    if (before?.view === view && before.at === at) return
    shown.current = { view, at }
    const { move, parent } = twigAt(tree, at)
    const board = session.boardAt(at)
    if (before?.view === view && at !== ROOT && parent === before.at && move) {
      if (!move.point) return
      const was = session.boardAt(parent).stones()
      void view.place(move.point, move.color, { last: false })
      const gone = [...was.black, ...was.white].filter((point) => !board.at(point))
      if (gone.length) void view.remove(gone)
      return
    }
    const { black, white } = board.stones()
    view.setStones(black, white)
  }, [view, session, tree, at])
}

/** Метки и земля поверх камней. */
function usePicture(view: BoardView | null, session: StudySession, cursor: Point | null): void {
  const { study, tree, at, reading } = session.use()
  const { land, best, numbers } = useStudyOptions()
  const { board: boardLook, stones } = useSettings()
  useEffect(() => {
    if (!view) return
    const board = session.boardAt(at)
    const marks = marksAt({ tree, at, board, marks: study.marks, hasNumbers: numbers })
    const isFresh = reading?.at === at
    const moves = best && study.help === 'full' && isFresh ? bestMarks(reading.value) : []
    const covered = new Set(moves.map(({ point }) => point))
    const counted = reading ? landOf(reading.value, board, !isFresh) : null
    const picture = apart(
      [...marks.filter(({ point }) => !covered.has(point)), ...moves],
      land ? (study.help === 'own' ? enclosedAt(board) : counted) : null,
      board,
    )
    view.marks([...picture.marks, ...(cursor ? [{ point: cursor, kind: 'ring' } as const] : [])])
    view.territory(picture.land)
  }, [view, session, study, tree, at, reading, land, best, numbers, cursor, boardLook, stones])
}

function useWheel(session: StudySession) {
  const place = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const host = place.current!
    let rolled = 0
    const roll = (event: WheelEvent) => {
      if (event.ctrlKey) return
      event.preventDefault()
      rolled += event.deltaMode ? Math.sign(event.deltaY) * NOTCH : event.deltaY
      const by = Math.trunc(rolled / NOTCH)
      if (!by) return
      rolled = 0
      session.step(Math.sign(by))
    }
    // React слушает колесо пассивно, а страницу под окном прокручивать не надо.
    host.addEventListener('wheel', roll, { passive: false })
    return () => host.removeEventListener('wheel', roll)
  }, [session])
  return place
}

export function StudyBoard({ session }: { session: StudySession }) {
  const { t } = useI18n()
  const { coords } = useSettings()
  const [view, setView] = useState<BoardView | null>(null)
  const [cursor, setCursor] = useState<Point | null>(null)
  const { study, isWide, tool } = session.use()
  const place = useWheel(session)
  const window = useMemo(() => (isWide ? wholeBoard(study.view.size) : study.view), [isWide, study.view])
  useEffect(() => view?.setView(window), [view, window])
  useStones(view, session)
  usePicture(view, session, cursor)
  const aim = (event: PointerEvent) => {
    const point = view?.pick(event.clientX, event.clientY) ?? null
    const can = point && tool !== 'letter' && !session.isOver && !session.board.refusal(session.color, point)
    view?.ghost(can ? point : null, session.color)
    return point
  }
  const onKeyDown = (event: KeyboardEvent) => {
    const step = event.shiftKey && ARROWS[event.key]
    if (step) setCursor(moveCursor(cursor, step, window))
    else if (event.key === 'Enter' && cursor) session.press(cursor)
    else return
    event.preventDefault()
  }
  const { size } = study.setup
  return (
    <>
      <div
        ref={place}
        className={styles['board']}
        tabIndex={0}
        role="application"
        aria-label={t(
          'Анализ. Стрелки листают ходы и ветки, Shift со стрелками двигает метку, Enter ставит камень',
        )}
        onKeyDown={onKeyDown}
        onPointerDown={(event) => {
          setCursor(null)
          aim(event)
        }}
        onPointerMove={aim}
        onPointerLeave={() => view?.ghost(null)}
        onPointerCancel={() => view?.ghost(null)}
        onPointerUp={(event) => {
          const point = event.button === 0 && aim(event)
          view?.ghost(null)
          if (point) session.press(point)
        }}
      >
        <PlainBoard ref={setView} className={styles['canvas']} coords={coords} pad={0} flat />
      </div>
      <span className={styles['spoken']} aria-live="assertive">
        {cursor && pointText(cursor, size, session.board.at(cursor) ?? undefined)}
      </span>
    </>
  )
}
