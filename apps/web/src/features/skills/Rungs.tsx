import { useI18n } from '@tropa/i18n'
import { cx } from '@tropa/ui'
import { rungNames } from '../../model/index.ts'
import styles from './Rungs.module.css'

export interface RungLine {
  text: string
  isOn: boolean
  /** В партиях тему не отследить. */
  isOff?: boolean | undefined
}
const OWN = 3

/** Четыре ступени сверху вниз: камень, название и пояснение. */
export function Rungs({ lines }: { lines: RungLine[] }) {
  const { phrase } = useI18n()
  return (
    <ol className={styles['rungs']}>
      {lines.map(({ text, isOn, isOff }, i) => (
        <li key={i} className={cx(isOn && styles['on'], isOff && styles['off'], i === OWN && styles['own'])}>
          <i />
          <div>
            <b>{phrase(rungNames[i])}</b>
            <span>{text}</span>
          </div>
        </li>
      ))}
    </ol>
  )
}
