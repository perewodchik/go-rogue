// Одно занятие курса «Приёмы» по имени из адреса.
import { useI18n } from '@tropa/i18n'
import { useState } from 'react'
import { Back } from '../Back.tsx'
import { dayOf } from '../corners/day.ts'
import { Frame } from '../corners/Frame.tsx'
import type { Course } from '../courses.ts'
import { goCourse, toCourse } from '../links.ts'
import { markPassed } from '../progress.ts'
import { TESUJI_MIX } from './briefs.ts'
import { TESUJI } from './lessons/index.ts'
import { tesujiMixFor } from './mix.ts'
import { Shuffled, TesujiCard } from './TesujiCard.tsx'

export default function TesujiPage({ course, id }: { course: Course; id: string }) {
  const { t } = useI18n()
  const { lessons } = course
  const at = lessons.findIndex((own) => own.id === id)
  const brief = lessons[at]!
  const isMix = id === TESUJI_MIX
  const pass = () => markPassed(brief)
  return (
    <>
      <Back to={toCourse(course.id)} label={t(course.title)} />
      {isMix ? (
        <Mix onPassed={pass} onNext={() => goCourse(course.id)} />
      ) : (
        <TesujiCard
          key={id}
          title={brief.title}
          lesson={TESUJI.find((own) => own.id === id)!}
          onPassed={pass}
          onNext={() => goCourse(lessons[at + 1]?.id ?? course.id)}
        />
      )}
    </>
  )
}

function Mix({ onPassed, onNext }: { onPassed(): void; onNext(): void }) {
  const [list] = useState(() => tesujiMixFor(dayOf(Date.now())))
  const steps = [
    {
      title: 'Найдите ход',
      about: 'Решённая с ошибкой позиция вернётся в конце.',
      show: () => (
        <Shuffled
          list={list}
          onDone={() => {
            onPassed()
            onNext()
          }}
        />
      ),
    },
  ]
  return <Frame title="Всё вместе" steps={steps} sources={SOURCES} count="tesuji" />
}
const SOURCES = [
  { article: 'Tesuji', about: 'что такое приём и зачем его искать' },
  { name: 'Joe’s Go Database', about: 'позиции из партий, лишние камни убраны' },
]
