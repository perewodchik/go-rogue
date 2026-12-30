// Вся тропа списком: открыть любой шаг, отметить пройденным, встать на любое место.
import { type BranchStop, type District, districts, people, positions } from '@tropa/content'
import { useState } from 'react'
import {
  currentDistrict,
  currentStep,
  findStep,
  isDone,
  markDone,
  standAt,
  stepTitle,
  useSaved,
} from '../../../model/index.ts'
import { type Activity, go, open } from '../../../nav/index.ts'
import { Act, Group, Row } from '../parts.tsx'
import { apply } from '../redraw.ts'
import { DuelScore } from './DuelScore.tsx'
import { StopRow } from './StopRow.tsx'

export function TrailTab() {
  const state = useSaved()
  const step = currentStep(state)
  return (
    <>
      <Group title={step ? `Сейчас: ${step.id} «${stepTitle(step)}»` : 'Тропа пройдена'}>
        <Row>
          {step && (
            <Act main onClick={() => open({ kind: 'step', step: step.id })}>
              Открыть
            </Act>
          )}
          {step && <Act onClick={() => apply(() => markDone(step.id, true))}>Засчитать и дальше</Act>}
          <Act onClick={() => apply(() => standAt('st-arrive'))}>В самое начало</Act>
          <Act onClick={() => apply(() => standAt(null))}>Пройти всё</Act>
        </Row>
      </Group>
      {districts.map((district) => (
        <DistrictSteps key={district.id} district={district} isHere={currentDistrict(state) === district} />
      ))}
    </>
  )
}

function DistrictSteps({ district, isHere }: { district: District; isHere: boolean }) {
  const [isOpen, setOpen] = useState(isHere)
  const state = useSaved()
  const { id, name, steps, branches } = district
  const done = steps.filter((step) => isDone(state, step.id)).length
  const side = (
    <Row>
      <Act onClick={() => go({ screen: 'trail', district: id })}>Показать</Act>
      <Act aria-expanded={isOpen} onClick={() => setOpen(!isOpen)}>
        {isOpen ? 'Свернуть' : 'Шаги'}
      </Act>
    </Row>
  )
  return (
    <Group title={`${name} · ${steps.length ? `${done} из ${steps.length}` : 'пока пусто'}`} side={side}>
      {isOpen &&
        steps.map((step) => (
          <div key={step.id}>
            <StopRow
              id={step.id}
              name={stepTitle(step)}
              note={step.kind === 'duel' ? `партия, ${people[step.rival].name}` : NAMES[step.kind]}
              activity={{ kind: 'step', step: step.id }}
              onStand={() => apply(() => standAt(step.id))}
            />
            {step.kind === 'duel' && <DuelScore id={step.id} />}
            {branches
              .filter(({ at }) => at === step.id)
              .flatMap(({ stops }) => stops)
              .map((stop) => (
                <BranchRow key={JSON.stringify(stop)} stop={stop} />
              ))}
          </div>
        ))}
    </Group>
  )
}
const NAMES = { lesson: 'урок', story: 'сцена', duel: 'партия', tasks: 'задачи' }

/** Остановка на ветке. Страницы открываются в книге, их отметка лежит среди прочитанного. */
function BranchRow({ stop }: { stop: BranchStop }) {
  const row = (id: string, name: string, activity: Activity) => (
    <StopRow isBranch id={id} name={name} note="ветка" activity={activity} />
  )
  if ('problems' in stop)
    return row(`drill-${stop.problems}`, `Задачи к уроку ${stop.problems}`, {
      kind: 'problems',
      lesson: stop.problems,
    })
  if ('set' in stop)
    return row(stop.set, `Подборка, задач ${stop.tasks.length}`, { kind: 'set', set: stop.set })
  if ('lesson' in stop)
    return row(stop.lesson, stepTitle(findStep(stop.lesson)!), { kind: 'step', step: stop.lesson })
  if ('position' in stop)
    return row(`pos-${stop.position}`, positions[stop.position]!.title, {
      kind: 'position',
      index: stop.position,
    })
  return null
}
