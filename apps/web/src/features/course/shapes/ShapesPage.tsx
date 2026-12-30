// Одно занятие курса «Живые и мёртвые формы» по имени из адреса.
import { useI18n } from '@tropa/i18n'
import { getSaved } from '../../../model/index.ts'
import { Back } from '../Back.tsx'
import { Mix } from '../corners/Gatherings.tsx'
import { noteRecall } from '../corners/repeat.ts'
import type { Course } from '../courses.ts'
import { goCourse, toCourse } from '../links.ts'
import { isPassed, markPassed } from '../progress.ts'
import { BoardsCard } from './BoardsCard.tsx'
import { SHAPES_MIX } from './briefs.ts'
import { SHAPES, WHERE } from './lessons/index.ts'
import { shapeMixFor } from './session.ts'
import { ShapeCard } from './ShapeCard.tsx'

export default function ShapesPage({ course, id }: { course: Course; id: string }) {
  const { t } = useI18n()
  return (
    <>
      <Back to={toCourse(course.id)} label={t(course.title)} />
      <Lesson key={id} course={course} id={id} />
    </>
  )
}

function Lesson({ course, id }: { course: Course; id: string }) {
  const { lessons } = course
  const at = lessons.findIndex((own) => own.id === id)
  const brief = lessons[at]!
  const isKnown = (lesson: string) => isPassed(getSaved(), { id: lesson })
  const pass = () => markPassed(brief)
  if (id === SHAPES_MIX)
    return <Mix itemsFor={shapeMixFor} back={course.id} isKnown={isKnown} onPassed={pass} />

  const shared = { title: brief.title, onNext: () => goCourse(lessons[at + 1]?.id ?? course.id) }
  if (id === WHERE.id) return <BoardsCard {...shared} lesson={WHERE} onPassed={pass} />
  // Первый проход начинает счёт дней до повторения.
  const passShapes = () => {
    if (!isKnown(id)) noteRecall(id, true)
    pass()
  }
  return <ShapeCard {...shared} lesson={SHAPES.find((own) => own.id === id)!} onPassed={passShapes} />
}
