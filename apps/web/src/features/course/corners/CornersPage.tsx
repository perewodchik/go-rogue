// Одно занятие курса «Углы» по имени из адреса.
import { useI18n } from '@tropa/i18n'
import { getSaved } from '../../../model/index.ts'
import { goCourse, toCourse } from '../links.ts'
import { Back } from '../Back.tsx'
import type { Course } from '../courses.ts'
import { isPassed, markPassed } from '../progress.ts'
import { MIX } from './briefs.ts'
import { ChoiceCard } from './ChoiceCard.tsx'
import { Mix } from './Gatherings.tsx'
import { LineCard } from './LineCard.tsx'
import { CHOICE, LINES } from './lessons/index.ts'
import { noteRecall } from './repeat.ts'
import { mixFor } from './session.ts'

export default function CornersPage({ course, id }: { course: Course; id: string }) {
  const { t } = useI18n()
  return (
    <>
      <Back to={toCourse(course.id)} label={t(course.title)} />
      <CornerLesson key={id} course={course} id={id} />
    </>
  )
}

function CornerLesson({ course, id }: { course: Course; id: string }) {
  const { lessons } = course
  const at = lessons.findIndex((own) => own.id === id)
  const brief = lessons[at]!
  const isKnown = (lesson: string) => isPassed(getSaved(), { id: lesson })
  if (id === MIX)
    return <Mix itemsFor={mixFor} back={course.id} isKnown={isKnown} onPassed={() => markPassed(brief)} />

  const shared = { title: brief.title, onNext: () => goCourse(lessons[at + 1]?.id ?? course.id) }
  if (id === CHOICE.id) return <ChoiceCard {...shared} lesson={CHOICE} onPassed={() => markPassed(brief)} />
  // Первый проход начинает счёт дней до повторения.
  const passLine = () => {
    if (!isKnown(id)) noteRecall(id, true)
    markPassed(brief)
  }
  return <LineCard {...shared} lesson={LINES.find((own) => own.id === id)!} onPassed={passLine} />
}
