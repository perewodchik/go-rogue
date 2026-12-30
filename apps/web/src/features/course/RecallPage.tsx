// Повторение по дням, общее для всех курсов: выученные линии углов и формы групп.
import { useI18n } from '@tropa/i18n'
import { Card } from '@tropa/ui'
import { useState } from 'react'
import { getSaved, useSaved } from '../../model/index.ts'
import { Back } from './Back.tsx'
import { dateOf, dayOf, dueToday, nextDue, noteRecall } from './corners/repeat.ts'
import { EndLink, Session } from './corners/Session.tsx'
import { linesFor } from './corners/session.ts'
import { COURSES, findPlace } from './courses.ts'
import { toCourse } from './links.ts'
import { shapesFor } from './shapes/session.ts'
import styles from './corners/corners.module.css'

export default function RecallPage() {
  const { t } = useI18n()
  // Список на сегодня собран один раз: сыгранное из него не пропадает на ходу.
  const [{ items, course }] = useState(() => {
    const [due, day] = [dueToday(getSaved()), dayOf(Date.now())]
    const items = [...linesFor(due, day), ...shapesFor(due, day)]
    const first = items[0]?.lesson
    return { items, course: first ? findPlace(first).course : COURSES.find(({ kind }) => kind === 'lines')! }
  })
  return (
    <>
      <Back to={toCourse(course.id)} label={t(course.title)} />
      {items.length ? (
        <Session
          title="Вспомнить сегодня"
          about="То, что вы уже учили. С ошибкой вернётся завтра, без ошибок позже."
          praise="Всё вспомнили. Когда придёт срок, спросим ещё раз."
          items={items}
          back={course.id}
          onLesson={noteRecall}
        />
      ) : (
        <NothingDue back={course.id} />
      )}
    </>
  )
}

function NothingDue({ back }: { back: string }) {
  const { t, date } = useI18n()
  const next = useSaved(nextDue)
  return (
    <Card className={styles['summary']}>
      <h1>{t('Вспомнить сегодня')}</h1>
      <p>
        {t('На сегодня всё.')} {next !== null && t('Следующий раз: {d}.', { d: date(dateOf(next)) })}
      </p>
      <EndLink to={back}>{t('К списку занятий')}</EndLink>
    </Card>
  )
}
