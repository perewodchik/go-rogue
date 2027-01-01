// Карточка сборника на странице «Практика». Вся карточка ведёт к списку, кнопка сразу к следующей задаче.
import { MiniBoard } from '@tropa/board'
import { type LifeBookId, lifeBooks } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { Button } from '@tropa/ui'
import { useSaved } from '../../model/index.ts'
import { go, open } from '../../nav/index.ts'
import { diagramOf } from './diagram.ts'
import styles from './LifeShelf.module.css'
import { Progress } from './SetProgress.tsx'
import { nextLife, solvedIn } from './sets.ts'
import { bookWords } from './words.ts'

export function LifeShelf({ book }: { book: LifeBookId }) {
  const { t } = useI18n()
  const state = useSaved()
  const solved = solvedIn(state, lifeBooks[book])
  const next = nextLife(state, book)
  const shown = next ?? lifeBooks[book][0]!
  const { title, about } = bookWords(book)
  const begin = () => {
    go({ screen: 'drills', life: book })
    if (next) open({ kind: 'life', book, problem: next.n })
  }
  return (
    <section className={styles['card']}>
      <MiniBoard position={diagramOf(shown)} size={112} />
      <div className={styles['words']}>
        <h3>
          <button onClick={() => go({ screen: 'drills', life: book })}>{title}</button>
        </h3>
        <p>{about}</p>
        <Progress of={lifeBooks[book]} />
      </div>
      <Button onClick={begin}>{!next ? t('Открыть список') : solved ? t('Продолжить') : t('Начать')}</Button>
    </section>
  )
}
