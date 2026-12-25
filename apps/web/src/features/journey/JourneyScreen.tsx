// Пути людей: слева кто приходил, справа что делал по порядку. Данные отдаёт сервер, и только хозяину сайта.
import type { Visit } from '@tropa/protocol'
import { Card, cx } from '@tropa/ui'
import { useMemo, useState } from 'react'
import { turnTo } from '../../nav/index.ts'
import { isCheck } from './core/checks.ts'
import { type Filter, filterPeople, NO_FILTER } from './core/filter.ts'
import { groupPeople } from './core/people.ts'
import styles from './Journey.module.css'
import { OverviewCard } from './OverviewCard.tsx'
import { PeopleCard } from './PeopleCard.tsx'
import { PersonPath } from './PersonPath.tsx'
import { useVisits } from './use-journey.ts'

/** Отбор остаётся, пока открыто приложение: из пути человека возвращаются к тому же списку. */
let kept = NO_FILTER

/** page: чей путь открыт, он же в адресе. */
export function JourneyScreen({ page }: { page?: string }) {
  const [round, setRound] = useState(0)
  const [filter, setFilter] = useState(kept)
  // Стёртые уходят из списка сразу, а место прокрутки не теряется.
  const [gone, setGone] = useState<ReadonlySet<string>>(new Set())
  const { data, error } = useVisits(round)
  const left = useMemo(() => (data ?? []).filter(({ id }) => !gone.has(id)), [data, gone])
  const checks = useMemo(() => left.filter(isCheck), [left])
  const isChecks = filter.who === 'checks'
  const people = useMemo(
    () => groupPeople(isChecks ? checks : left.filter((visit) => !isCheck(visit))),
    [left, checks, isChecks],
  )
  const shown = useMemo(() => filterPeople(people, filter), [people, filter])
  const visits = useMemo(() => shown.flatMap(({ visits }) => visits).sort((a, b) => b.seen - a.seen), [shown])
  const open = (key?: string) => turnTo({ screen: 'dev', tool: 'journey', ...(key && { page: key }) })
  const pick = (next: Filter) => setFilter((kept = next))
  const forget = (visits: readonly Visit[]) => setGone(new Set([...gone, ...visits.map(({ id }) => id)]))
  if (error)
    return (
      <Card>
        <p>Пути не открылись: {error} Их видит только хозяин сайта, вошедший в свой аккаунт.</p>
      </Card>
    )
  if (!data) return <p>Загружаем…</p>
  const chosen = people.find(({ key }) => key === page)
  return (
    <div className={cx(styles['journey'], chosen && styles['chosen'])}>
      <PeopleCard
        {...{ people, shown, chosen, filter }}
        checks={checks.length}
        onFilter={pick}
        onOpen={open}
        onRefresh={() => setRound(round + 1)}
        onRemoved={forget}
      />
      {chosen ? (
        <PersonPath key={chosen.key} person={chosen} onBack={() => open()} onRemoved={forget} />
      ) : (
        <OverviewCard visits={visits} />
      )}
    </div>
  )
}
