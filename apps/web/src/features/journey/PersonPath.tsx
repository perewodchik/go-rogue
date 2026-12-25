// Путь одного человека: заходы, в них остановки, а внутри остановки каждое событие.
import type { JourneyStep, Visit } from '@tropa/protocol'
import { Card, cx } from '@tropa/ui'
import { useMemo } from 'react'
import { buildPath, type Stop } from './core/path.ts'
import { type Person, visitWords } from './core/people.ts'
import { lastProfile, profileRows } from './core/profile.ts'
import { durationWords, stepWords } from './core/words.ts'
import styles from './Journey.module.css'
import { useSteps } from './use-journey.ts'

const day = (time: number) =>
  new Date(time).toLocaleString('ru-RU', {
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  })
const clock = (time: number) => new Date(time).toLocaleTimeString('ru-RU')

export function PersonPath({ person }: { person: Person }) {
  const { name, login, visits, first } = person
  const { data, error } = useSteps(visits)
  const profile = useMemo(() => data && lastProfile(data), [data])
  return (
    <Card className={styles['path']}>
      <h2>{name}</h2>
      <p className={styles['soft']}>
        {login ? `Логин ${login}` : 'Без аккаунта'}, ключ {visits.find(({ who }) => who)?.who ?? 'нет'},
        впервые {day(first)}
      </p>
      {!data && <p>{error || 'Загружаем…'}</p>}
      {profile && (
        <dl>
          {profileRows(profile).map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {data?.map(({ visit, steps }) => (
        <VisitPath key={visit} visit={visits.find(({ id }) => id === visit)!} steps={steps} />
      ))}
    </Card>
  )
}

function VisitPath({ visit, steps }: { visit: Visit; steps: readonly JourneyStep[] }) {
  const path = useMemo(() => buildPath(steps), [steps])
  if (!path.length) return null
  const [from, to] = [steps[0]!.at, steps.at(-1)!.at]
  return (
    <section>
      <h3>
        {day(from)}, {durationWords(to - from)}
      </h3>
      <p className={styles['soft']}>{visitWords(visit)}</p>
      <ol>
        {path.map((stop) => (
          <StopRow key={stop.at} stop={stop} />
        ))}
      </ol>
    </section>
  )
}

function StopRow({ stop }: { stop: Stop }) {
  const { at, ms, kind, title, cause, facts, tone, steps } = stop
  return (
    <li className={cx(kind === 'sit' && styles['sit'], tone && styles[tone])}>
      <details>
        <summary>
          <b>{title}</b>
          <time>
            {clock(at)}, {durationWords(ms)}
          </time>
          {(cause || facts.length > 0) && <small>{[cause, ...facts].filter(Boolean).join(' · ')}</small>}
        </summary>
        <ul>
          {steps.map((step) => (
            <li key={step.at}>
              <time>{clock(step.at)}</time> {stepWords(step)}
            </li>
          ))}
        </ul>
      </details>
    </li>
  )
}
