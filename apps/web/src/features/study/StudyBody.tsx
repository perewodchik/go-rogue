import type { KeyboardEvent } from 'react'
import { MoveKeys } from './MoveKeys.tsx'
import type { StudySession } from './session.ts'
import styles from './StudyBody.module.css'
import { StudyBoard } from './StudyBoard.tsx'
import { Tools } from './Tools.tsx'
import { TreeView } from './TreeView.tsx'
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
  // В ряду инструментов стрелки выбирают соседний.
  if ((event.target as Element).closest('[role="radiogroup"]')) return
  const press = keysOf(session)[event.key]
  if (!press) return
  event.preventDefault()
  press()
}

export const StudyBody = ({ session }: { session: StudySession }) => (
  <div className={styles['body']}>
    <div className={styles['parts']}>
      <StudyBoard session={session} />
      <div className={styles['panel']}>
        <Verdict session={session} />
        <MoveKeys session={session} />
        <Tools session={session} />
        <TreeView session={session} />
      </div>
    </div>
  </div>
)
