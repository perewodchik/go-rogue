import { people, type PersonId } from '@tropa/content'
import type { CSSProperties } from 'react'
import { artUrl } from '../../model/index.ts'
import styles from './RivalHead.module.css'
import { nameOf } from './texts.ts'

/** Портрет, имя и строка под ним: условия, итог или место разбора. */
export function RivalHead({ rival, under }: { rival: PersonId; under: string[] }) {
  return (
    <figure className={styles['rival']} style={{ '--c': people[rival].color } as CSSProperties}>
      <div className={styles['portrait']}>
        <img src={artUrl(rival)} alt="" />
      </div>
      <figcaption>
        <b>{nameOf(rival)}</b>
        <span className={styles['under']}>
          {under.filter(Boolean).map((line) => (
            <span key={line}>{line}</span>
          ))}
        </span>
      </figcaption>
    </figure>
  )
}
