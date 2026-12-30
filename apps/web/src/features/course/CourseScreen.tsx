// Курс: оглавление, а по адресу занятия само занятие.
import { useI18n } from '@tropa/i18n'
import { Card, cx, Page } from '@tropa/ui'
import { lazy, Suspense } from 'react'
import { Back } from './Back.tsx'
import { RECALL } from './corners/briefs.ts'
import { RecallCard } from './corners/RecallCard.tsx'
import { type Course, findPlace } from './courses.ts'
import { LessonPage } from './LessonPage.tsx'
import { Lessons, NextLesson } from './Lessons.tsx'
import { toDrills } from './links.ts'
import { CourseSource } from './Source.tsx'
import styles from './course.module.css'

const CornersPage = lazy(() => import('./corners/CornersPage.tsx'))
const ShapesPage = lazy(() => import('./shapes/ShapesPage.tsx'))
const RecallPage = lazy(() => import('./RecallPage.tsx'))

/** lesson из адреса: занятие или курс. Незнакомое открывает оглавление первого курса. */
export function CourseScreen({ lesson }: { lesson?: string | undefined }) {
  const { course, at } = findPlace(lesson)
  const isRecall = lesson === RECALL
  if (isRecall || (at >= 0 && course.kind !== 'reading')) {
    const StepsPage = course.kind === 'shapes' ? ShapesPage : CornersPage
    return (
      <Page className={cx(styles['course'], styles['wide'])}>
        <Suspense fallback={null}>
          {isRecall ? <RecallPage /> : <StepsPage course={course} id={lesson!} />}
        </Suspense>
      </Page>
    )
  }
  return (
    <Page className={styles['course']}>
      {at >= 0 && course.kind === 'reading' ? (
        <LessonPage course={course} at={at} />
      ) : (
        <Contents course={course} />
      )}
    </Page>
  )
}

function Contents({ course }: { course: Course }) {
  const { t } = useI18n()
  return (
    <>
      <Back to={toDrills()} label={t('Практика')} />
      <header className={styles['intro']}>
        <h1>{t(course.title)}</h1>
        <p>{t(course.about)}</p>
      </header>
      {course.kind !== 'reading' && <RecallCard />}
      <Card>
        <Lessons course={course} />
        <CourseSource kind={course.kind} />
      </Card>
      <NextLesson course={course} />
    </>
  )
}
