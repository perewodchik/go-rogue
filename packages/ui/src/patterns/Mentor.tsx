import { type Face, Portrait } from '../primitives/Portrait.tsx'
import styles from './Mentor.module.css'

/** Кто ведёт урок. warning стоит под именем красным: «Осторожно». */
export function Mentor({ face, name, warning }: { face: Face; name: string; warning?: string }) {
  return (
    <div className={styles['mentor']}>
      <Portrait {...face} />
      <div>
        <b>{name}</b>
        {warning && <span>{warning}</span>}
      </div>
    </div>
  )
}
