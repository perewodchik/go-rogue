// Список людей: отбор сверху, у каждого человека своё «удалить», чтобы не открывать его путь.
import type { Visit } from '@tropa/protocol'
import { Button, Card, cx, Icon, TextInput } from '@tropa/ui'
import { useState } from 'react'
import { type Filter, isEmpty, NO_FILTER, SHORT } from './core/filter.ts'
import type { Person } from './core/people.ts'
import styles from './Journey.module.css'
import { AskRemove, Remove } from './Remove.tsx'
import { MOST_AT_ONCE } from './use-journey.ts'

const when = (time: number) =>
  new Date(time).toLocaleString('ru-RU', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
const visitsOf = (people: readonly Person[]): Visit[] => people.flatMap(({ visits }) => visits)
const today = (visits: readonly Visit[]) => visits.filter(({ seen }) => Date.now() - seen < 864e5).length

interface PeopleCardProps {
  people: readonly Person[]
  /** Кто прошёл отбор. */
  shown: readonly Person[]
  chosen: Person | undefined
  /** Сколько заходов похоже на проверки сайта. */
  checks: number
  filter: Filter
  onFilter(filter: Filter): void
  onOpen(key?: string): void
  onRefresh(): void
  onRemoved(visits: readonly Visit[]): void
}
export function PeopleCard(props: PeopleCardProps) {
  const { people, shown, chosen, checks, filter, onFilter, onOpen, onRefresh, onRemoved } = props
  const visits = visitsOf(shown)
  const isAll = isEmpty(filter)
  return (
    <Card className={styles['people']}>
      <header>
        <h2>Люди</h2>
        <Button onClick={onRefresh}>Обновить</Button>
      </header>
      <Filters filter={filter} onChange={onFilter} />
      <p className={styles['soft']}>
        Людей {isAll ? people.length : `${shown.length} из ${people.length}`}, заходов {visits.length}, за
        сутки {today(visits)}
        {checks > 0 && filter.who !== 'checks' && `. Похоже на проверки, отдельно: ${checks}`}
      </p>
      {!isAll && (
        <div className={styles['picked']}>
          <Button onClick={() => onFilter(NO_FILTER)}>Сбросить</Button>
          {shown.length > 0 && (
            <Remove
              key={visits.length}
              visits={visits}
              name={`Удалить всех: ${shown.length}`}
              onDone={() => onRemoved(visits)}
            />
          )}
        </div>
      )}
      <button type="button" className={styles['all']} aria-pressed={!chosen} onClick={() => onOpen()}>
        <b>{isAll ? 'Все вместе' : 'Отобранные вместе'}</b>
        <small>последних заходов {Math.min(MOST_AT_ONCE, visits.length)}</small>
      </button>
      {shown.map((person) => (
        <PersonRow
          key={person.key}
          person={person}
          isOpen={person === chosen}
          onOpen={() => onOpen(person.key)}
          onRemoved={() => onRemoved(person.visits)}
        />
      ))}
    </Card>
  )
}

const CHOICES = {
  who: ['Кто', { all: 'Все люди', accounts: 'С аккаунтом', guests: 'Гости', checks: 'Похоже на проверки' }],
  when: ['Когда', { all: 'Всё время', day: 'За сутки', week: 'За неделю' }],
  device: ['С чего', { all: 'Все экраны', phone: 'Телефон', computer: 'Компьютер' }],
  size: ['Сколько', { all: 'Любой путь', short: `До ${SHORT} событий`, long: `Больше ${SHORT}` }],
} as const

function Filters({ filter, onChange }: { filter: Filter; onChange(filter: Filter): void }) {
  return (
    <div className={styles['filters']} role="group" aria-label="Отбор">
      <TextInput
        type="search"
        aria-label="Найти человека"
        placeholder="Имя, адрес, страна"
        value={filter.text}
        onChange={({ target }) => onChange({ ...filter, text: target.value })}
      />
      {(Object.keys(CHOICES) as (keyof typeof CHOICES)[]).map((key) => {
        const [label, options] = CHOICES[key]
        return (
          <select
            key={key}
            aria-label={label}
            value={filter[key]}
            data-on={filter[key] !== 'all' || undefined}
            onChange={({ target }) => onChange({ ...filter, [key]: target.value })}
          >
            {Object.entries(options).map(([value, name]) => (
              <option key={value} value={value}>
                {name}
              </option>
            ))}
          </select>
        )
      })}
    </div>
  )
}

interface PersonRowProps {
  person: Person
  isOpen: boolean
  onOpen(): void
  onRemoved(): void
}
function PersonRow({ person, isOpen, onOpen, onRemoved }: PersonRowProps) {
  const { name, login, visits, steps, last } = person
  const [isAsking, setAsking] = useState(false)
  return (
    <div className={cx(styles['person'], !login && styles['guest'])}>
      <button type="button" aria-pressed={isOpen} onClick={onOpen}>
        <b>{name}</b>
        <small>
          {when(last)} · заходов {visits.length} · событий {steps}
        </small>
      </button>
      <button
        type="button"
        className={styles['cross']}
        aria-label={`Удалить: ${name}`}
        title="Удалить"
        aria-expanded={isAsking}
        onClick={() => setAsking(!isAsking)}
      >
        <Icon name="close" />
      </button>
      {isAsking && (
        <AskRemove
          visits={visits}
          title={`Удалить путь «${name}»?`}
          onDone={onRemoved}
          onNo={() => setAsking(false)}
        />
      )}
    </div>
  )
}
