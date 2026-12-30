import { BLEED } from '@tropa/board'
import type { CSSProperties, KeyboardEvent } from 'react'
import { MoveRow } from './MoveRow.tsx'
import { Parts } from './Parts.tsx'
import type { Layout } from './place.ts'
import type { StudySession } from './session.ts'
import { StudyBoard } from './StudyBoard.tsx'
import styles from './StudyBody.module.css'
import { Verdict } from './Verdict.tsx'

function keysOf(session: StudySession): Record<string, () => void> {
  return {
    ArrowLeft: () => session.step(-1),
    ArrowRight: () => session.step(1),
    ArrowUp: () => session.beside(-1),
    ArrowDown: () => session.beside(1),
    Home: () => session.step(-Infinity),
    End: () => session.step(Infinity),
    Delete: session.erase,
  }
}

/** Стрелки ходят по дереву, как на других сайтах. Стол и книга под окном их не слышат. */
export const pressing = (session: StudySession) => (event: KeyboardEvent) => {
  if (event.key === 'Escape') return
  event.stopPropagation()
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.defaultPrevented) return
  // В заметке клавиши двигают курсор.
  if ((event.target as Element).closest('input')) return
  const press = keysOf(session)[event.key]
  if (!press) return
  event.preventDefault()
  press()
}

export function StudyBody({ session, layout }: { session: StudySession; layout: Layout }) {
  const { board, parts, isWide, isRoomy } = layout
  const bleed = { bleed: board.width * BLEED.side, below: board.width * BLEED.tall }
  const sizes = { wide: board.width, tall: board.height, ...bleed, ...parts }
  const style = Object.fromEntries(Object.entries(sizes).map(([name, size]) => [`--${name}`, `${size}px`]))
  return (
    <div className={styles['body']} data-wide={isWide || undefined} style={style as CSSProperties}>
      <StudyBoard session={session} />
      <div className={styles['panel']}>
        <Verdict session={session} />
        <MoveRow session={session} />
        <Parts session={session} isRoomy={isRoomy} />
      </div>
    </div>
  )
}
