// Пути людей: слева кто приходил, справа что делал по порядку. Данные отдаёт сервер, и только хозяину сайта.
import type { Visit } from '@tropa/protocol'
import { Button, Card, cx } from '@tropa/ui'
import { useMemo, useState } from 'react'
import { turnTo } from '../../nav/index.ts'
import { groupPeople, type Person } from './core/people.ts'
import styles from './Journey.module.css'
import { OverviewCard } from './OverviewCard.tsx'
import { PersonPath } from './PersonPath.tsx'
import { MOST_AT_ONCE, useVisits } from './use-journey.ts'

const when = (time: number) =>
  new Date(time).toLocaleString('ru-RU', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })

/** page: чей путь открыт, он же в адресе. */
export function JourneyScreen({ page }: { page?: string }) {
  const [round, setRound] = useState(0)
  const { data: visits, error } = useVisits(round)
  const people = useMemo(() => groupPeople(visits ?? []), [visits])
  const open = (key?: string) => turnTo({ screen: 'dev', tool: 'journey', ...(key && { page: key }) })
  if (error)
    return (
      <Card>
        <p>Пути не открылись: {error} Их видит только хозяин сайта, вошедший в свой аккаунт.</p>
      </Card>
    )
  if (!visits) return <p>Загружаем…</p>
  const chosen = people.find(({ key }) => key === page)
  return (
    <div className={cx(styles['journey'], chosen && styles['chosen'])}>
      <Card className={styles['people']}>
        <header>
          <h2>Люди</h2>
          <Button onClick={() => setRound(round + 1)}>Обновить</Button>
        </header>
        <p className={styles['soft']}>
          Людей {people.length}, заходов {visits.length}, за сутки {today(visits)}
        </p>
        <button type="button" aria-pressed={!chosen} onClick={() => open()}>
          <b>Все вместе</b>
          <small>последние {Math.min(MOST_AT_ONCE, visits.length)} заходов</small>
        </button>
        {people.map((person) => (
          <PersonRow
            key={person.key}
            person={person}
            isOpen={person === chosen}
            onOpen={() => open(person.key)}
          />
        ))}
      </Card>
      {chosen ? (
        <PersonPath
          key={chosen.key}
          person={chosen}
          onBack={() => open()}
          onRemoved={() => setRound(round + 1)}
        />
      ) : (
        <OverviewCard visits={visits} />
      )}
    </div>
  )
}

const today = (visits: readonly Visit[]) => visits.filter(({ seen }) => Date.now() - seen < 864e5).length

function PersonRow({ person, isOpen, onOpen }: { person: Person; isOpen: boolean; onOpen(): void }) {
  const { name, login, visits, steps, last } = person
  return (
    <button type="button" className={cx(!login && styles['guest'])} aria-pressed={isOpen} onClick={onOpen}>
      <b>{name}</b>
      <small>
        {login ? 'аккаунт' : 'гость'} · {when(last)} · заходов {visits.length} · событий {steps}
      </small>
    </button>
  )
}
