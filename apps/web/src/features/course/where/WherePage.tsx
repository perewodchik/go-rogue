// Один набор «Где ходить?» по имени из адреса.
import { useI18n } from '@tropa/i18n'
import { StepStones } from '@tropa/ui'
import { useState } from 'react'
import { Back } from '../Back.tsx'
import { Frame } from '../corners/Frame.tsx'
import type { Course } from '../courses.ts'
import { goCourse, toCourse } from '../links.ts'
import { markPassed } from '../progress.ts'
import { type Position, WHERE } from './positions.ts'
import { WhereAsk } from './WhereAsk.tsx'

const SOURCES = [{ name: 'Joe’s Go Database', about: 'партии людей, из которых взяты позиции' }]

export default function WherePage({ course, id }: { course: Course; id: string }) {
  const { t } = useI18n()
  const at = course.lessons.findIndex((own) => own.id === id)
  const brief = course.lessons[at]!
  const steps = [
    {
      title: 'Найдите ход',
      about: 'Десять мест из настоящих партий. У каждого варианта своя цена и причина.',
      show: () => (
        <Walk
          list={WHERE[id]!}
          onDone={() => {
            markPassed(brief)
            goCourse(course.lessons[at + 1]?.id ?? course.id)
          }}
        />
      ),
    },
  ]
  return (
    <>
      <Back to={toCourse(course.id)} label={t(course.title)} />
      <Frame key={id} title={brief.title} steps={steps} sources={SOURCES} count="games" />
    </>
  )
}

function Walk({ list, onDone }: { list: Position[]; onDone(): void }) {
  const { t } = useI18n()
  const [at, setAt] = useState(0)
  return (
    <WhereAsk
      key={at}
      position={list[at]!}
      count={
        <StepStones label={t('{k} из {n}', { k: at + 1, n: list.length })} at={at} count={list.length} />
      }
      onNext={() => (at + 1 < list.length ? setAt(at + 1) : onDone())}
    />
  )
}
