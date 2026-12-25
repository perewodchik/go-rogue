// Путь одного человека: заходы, в них остановки, а внутри остановки каждое событие.
import type { JourneyStep, Visit } from '@tropa/protocol'
import { Button, Card, cx, Icon } from '@tropa/ui'
import { useMemo } from 'react'
import { buildPath, type Stop } from './core/path.ts'
import { deviceWords, type Person, visitWords } from './core/people.ts'
import { lastProfile, profileRows } from './core/profile.ts'
import { durationWords, stepWords } from './core/words.ts'
import styles from './Journey.module.css'
import { Remove } from './Remove.tsx'
import { useSteps } from './use-journey.ts'

const day = (time: number) =>
  new Date(time).toLocaleString('ru-RU', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
const clock = (time: number) => new Date(time).toLocaleTimeString('ru-RU')

interface PersonPathProps {
  person: Person
  /** На телефоне список людей не рядом: сюда возвращаются. */
  onBack(): void
  onRemoved(visits: readonly Visit[]): void
}
export function PersonPath({ person, onBack, onRemoved }: PersonPathProps) {
  const { name, login, visits, first } = person
  const { data, error } = useSteps(visits)
  const profile = useMemo(() => data && lastProfile(data), [data])
  const shown = data?.filter(({ steps }) => steps.length) ?? []
  return (
    <Card className={styles['path']}>
      <Button className={styles['back']} onClick={onBack}>
        <Icon name="prev" />
        Все люди
      </Button>
      <h2>{name}</h2>
      <p className={styles['soft']}>
        {login ? `Логин ${login}` : 'Без аккаунта'}, ключ {visits.find(({ who }) => who)?.who ?? 'нет'},
        впервые {day(first)}
      </p>
      {!data && <p>{error || 'Загружаем…'}</p>}
      {profile && (
        <details className={styles['profile']}>
          <summary>Профиль</summary>
          <dl>
            {profileRows(profile).map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </details>
      )}
      {shown.map(({ visit, steps }, i) => (
        <VisitPath
          key={visit}
          visit={visits.find(({ id }) => id === visit)!}
          steps={steps}
          isOpen={!i}
          onRemoved={onRemoved}
        />
      ))}
      {visits.length > 1 && (
        <Remove visits={visits} name="Удалить все заходы" onDone={() => onRemoved(visits)} />
      )}
    </Card>
  )
}

interface VisitPathProps {
  visit: Visit
  steps: readonly JourneyStep[]
  /** Открыт сразу только последний заход. */
  isOpen: boolean
  onRemoved(visits: readonly Visit[]): void
}
/** Заход это одна строка, а путь по остановкам раскрывается под ней. */
function VisitPath({ visit, steps, isOpen, onRemoved }: VisitPathProps) {
  const path = useMemo(() => buildPath(steps), [steps])
  const [from, to] = [steps[0]!.at, steps.at(-1)!.at]
  return (
    <details className={styles['visit']} open={isOpen}>
      <summary>
        <b>{day(from)}</b>
        <span>{durationWords(to - from)}</span>
        <small>
          остановок {path.length} · {deviceWords(visit)}
        </small>
      </summary>
      <p className={styles['soft']}>{visitWords(visit)}</p>
      <ol>
        {path.map((stop) => (
          <StopRow key={stop.at} stop={stop} />
        ))}
      </ol>
      <Remove visits={[visit]} name="Удалить заход" onDone={() => onRemoved([visit])} />
    </details>
  )
}

function StopRow({ stop }: { stop: Stop }) {
  const { at, ms, kind, title, cause, facts, tone, steps } = stop
  return (
    <li className={cx(kind === 'sit' && styles['sit'], tone && styles[tone])}>
      <details>
        <summary>
          <time>{clock(at)}</time>
          <span>
            <b>{title}</b> <small>{[cause, ...facts].filter(Boolean).join(' · ')}</small>
          </span>
          <time>{durationWords(ms)}</time>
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
