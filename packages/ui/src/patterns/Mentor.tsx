import { type Face, Portrait } from '../primitives/Portrait.tsx'
import styles from './Mentor.module.css'

/** Кто ведёт урок. */
export function Mentor({ face, name }: { face: Face; name: string }) {
  return (
    <div className={styles['mentor']}>
      <Portrait {...face} />
      <b>{name}</b>
    </div>
  )
}
