import type { Visit } from '@tropa/protocol'
import { Card } from '@tropa/ui'
import { useMemo } from 'react'
import { type Count, overviewOf } from './core/overview.ts'
import styles from './Journey.module.css'
import { useSteps } from './use-journey.ts'

/** Пути последних заходов вместе. */
export function OverviewCard({ visits }: { visits: readonly Visit[] }) {
  const { data, error } = useSteps(visits)
  const overview = useMemo(() => data && overviewOf(data), [data])
  if (!visits.length) return <p>Пока никто не приходил.</p>
  if (!overview) return <p>{error || 'Загружаем…'}</p>
  return (
    <Card className={styles['overview']}>
      <h2>Все вместе</h2>
      <Counts about="Частые переходы" counts={overview.moves} />
      <Counts about="Где закончили заход" counts={overview.ends} />
      <Counts about="Где ошибаются" counts={overview.hard} />
    </Card>
  )
}

function Counts({ about, counts }: { about: string; counts: readonly Count[] }) {
  return (
    <section>
      <h3>{about}</h3>
      {counts.length ? (
        <ol>
          {counts.map(({ name, count }) => (
            <li key={name}>
              <span>{name}</span>
              <b>{count}</b>
            </li>
          ))}
        </ol>
      ) : (
        <p className={styles['soft']}>Пока пусто.</p>
      )}
    </section>
  )
}
