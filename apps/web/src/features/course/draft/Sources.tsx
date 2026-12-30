// Откуда взята каждая мысль. Окно поверх страницы: занятие под ним не двигается.
// Нажатие мимо и Escape закрывают его сами, это делает браузер.
import { Button } from '@tropa/ui'
import { useId } from 'react'
import type { LineLesson, Proof } from './line.ts'
import styles from './Sources.module.css'

const articleOf = (name: string) => `https://senseis.xmp.net/?${name}`

/** Ход или позиция этого шага и то, на чём они держатся. */
export interface Claim {
  name: string
  proof: Proof
}

export function Sources({ lesson: { sources }, claims }: { lesson: LineLesson; claims: Claim[] }) {
  const id = useId()
  return (
    <>
      <button type="button" className={styles['open']} popoverTarget={id}>
        Источники
      </button>
      <section id={id} popover="auto" className={styles['window']} aria-label="Источники">
        <h2>Источники</h2>
        {claims.length > 0 && (
          <>
            <h3>К этому шагу</h3>
            <ul>
              {claims.map((claim) => (
                <ClaimLine key={claim.name} {...claim} />
              ))}
            </ul>
          </>
        )}
        <h3>Ко всему занятию</h3>
        <ul>
          {sources.map(({ name, about, link }) => (
            <li key={name}>
              {link ? <Article name={link}>{name}</Article> : <b>{name}</b>}: {about}.
            </li>
          ))}
        </ul>
        <Button popoverTarget={id} popoverTargetAction="hide">
          Закрыть
        </Button>
      </section>
    </>
  )
}

const Article = ({ name, children }: { name: string; children: string }) => (
  <a href={articleOf(name)} target="_blank" rel="noreferrer">
    {children}
  </a>
)

function ClaimLine({ name, proof: { article, book, katago } }: Claim) {
  return (
    <li>
      <b>{name}</b>: {article && <Article name={article}>статья</Article>}
      {article && (book || katago) && '; '}
      {[book, katago && `KataGo: ${katago}`].filter(Boolean).join('; ')}
    </li>
  )
}
