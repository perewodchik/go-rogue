// Позиции подряд, без названия темы. В конце не оценка, а список того, что повторить.
import { useI18n } from '@tropa/i18n'
import { ButtonLink, Card, NoteBox } from '@tropa/ui'
import { type ReactNode, useState } from 'react'
import { toCourse } from '../links.ts'
import { ProveAsk } from '../shapes/ProveAsk.tsx'
import { SHAPE_BRIEFS } from '../shapes/briefs.ts'
import type { ShapeItem } from '../shapes/session.ts'
import { StatusAsk } from '../shapes/StatusAsk.tsx'
import { BRIEFS } from './briefs.ts'
import { Ask } from './Questions.tsx'
import { Round } from './Round.tsx'
import type { Item as LineItem } from './session.ts'
import styles from './corners.module.css'

/** Линия, вопрос про угол, вопрос о группе или позиция, которую доигрывают. */
export type Item = LineItem | ShapeItem
interface SessionProps {
  title: string
  about: string
  items: Item[]
  /** Линии или формы занятия сыграны все. isClean: ни в одной не ошиблись. */
  onLesson(lesson: string, isClean: boolean): void
  onFinish?(): void
  /** Что сказать в конце, когда ошибок не было. */
  praise: string
  back: string
}

export function Session({ title, about, items, onLesson, onFinish, praise, back }: SessionProps) {
  const { t } = useI18n()
  const [at, setAt] = useState(0)
  const [missed, setMissed] = useState<readonly string[]>([])
  const item = items[at]
  const next = (isClean: boolean) => {
    const { lesson, kind } = item!
    const wrong = isClean || missed.includes(lesson) ? missed : [...missed, lesson]
    setMissed(wrong)
    const isDone = !items.slice(at + 1).some((own) => own.kind !== 'ask' && own.lesson === lesson)
    if (kind !== 'ask' && (isDone || !isClean)) onLesson(lesson, !wrong.includes(lesson))
    if (at + 1 === items.length) onFinish?.()
    setAt(at + 1)
  }
  return (
    <Card className={item ? styles['lesson'] : styles['summary']}>
      <header className={styles['head']}>
        <h1>{t(title)}</h1>
        <div className={styles['step']}>
          <p>{t(about)}</p>
        </div>
      </header>
      {item ? (
        <ItemView
          key={at}
          item={item}
          count={t('{k} из {n}', { k: at + 1, n: items.length })}
          onNext={next}
        />
      ) : (
        <Summary {...{ missed, praise, back }} />
      )}
    </Card>
  )
}

interface ItemProps {
  item: Item
  count: string
  onNext(isClean: boolean): void
}
function ItemView({ item, count, onNext }: ItemProps) {
  const { t } = useI18n()
  if (item.kind === 'ask')
    return <Ask {...item} title={t('Найдите лучший ход')} count={count} onNext={onNext} />
  if (item.kind === 'status') return <StatusAsk {...{ count, onNext }} quiz={item.quiz} />
  if (item.kind === 'prove') return <ProveAsk {...{ count, onNext }} task={item.task} />
  const { part, turn, isSwapped } = item
  return (
    <Round
      {...{ part, turn, isSwapped, count, onNext }}
      given={part.known}
      side="both"
      help="none"
      title={t('Сыграйте вариант за обе стороны')}
      note={(isClean) => (isClean ? t('Без ошибок.') : t('Сыграно, но этот вариант стоит повторить.'))}
    />
  )
}

/** Конец: занятия, где были ошибки. */
function Summary({ missed, praise, back }: { missed: readonly string[]; praise: string; back: string }) {
  const { t } = useI18n()
  return (
    <div className={styles['ending']}>
      {missed.length ? (
        <>
          <h2>{t('Что повторить')}</h2>
          <ul className={styles['branches']}>
            {[...BRIEFS, ...SHAPE_BRIEFS]
              .filter(({ id }) => missed.includes(id))
              .map(({ id, title }) => (
                <li key={id}>
                  <a {...toCourse(id)}>{t(title)}</a>
                </li>
              ))}
          </ul>
        </>
      ) : (
        <NoteBox tone="ok">{t(praise)}</NoteBox>
      )}
      <EndLink to={back}>{t('К списку занятий')}</EndLink>
    </div>
  )
}

export const EndLink = ({ to, children }: { to: string; children: ReactNode }) => (
  <ButtonLink variant="primary" {...toCourse(to)}>
    {children}
  </ButtonLink>
)
