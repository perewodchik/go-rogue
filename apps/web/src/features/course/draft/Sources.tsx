// Откуда взята каждая мысль: коротко под ходом и списком в конце занятия.
import { Card } from '@tropa/ui'
import type { LineLesson, Proof } from './line.ts'
import styles from './CornersDraft.module.css'

const articleOf = (name: string) => `https://senseis.xmp.net/?${name}`

export function ProofLine({ proof: { article, book, katago } }: { proof: Proof }) {
  return (
    <p className={styles['proof']}>
      {article && (
        <a href={articleOf(article)} target="_blank" rel="noreferrer">
          Статья
        </a>
      )}
      {book && <span>{book}</span>}
      {katago && <span>KataGo: {katago}</span>}
    </p>
  )
}

export function Sources({ lesson: { sources } }: { lesson: LineLesson }) {
  return (
    <Card>
      <h2>Откуда это</h2>
      <ul className={styles['sources']}>
        {sources.map(({ name, about, link }) => (
          <li key={name}>
            {link ? (
              <a href={articleOf(link)} target="_blank" rel="noreferrer">
                {name}
              </a>
            ) : (
              <b>{name}</b>
            )}
            : {about}.
          </li>
        ))}
      </ul>
    </Card>
  )
}
