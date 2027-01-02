// Курс: оглавление, а по адресу занятия само занятие.
import { useI18n } from '@tropa/i18n'
import { Card, cx, Page } from '@tropa/ui'
import { lazy, Suspense } from 'react'
import { Back } from './Back.tsx'
import { type Course, findPlace } from './courses.ts'
import { LessonPage } from './LessonPage.tsx'
import { Lessons, NextLesson } from './Lessons.tsx'
import { toKnowledge } from './links.ts'
import { CourseSource } from './Source.tsx'
import styles from './course.module.css'

const CornersPage = lazy(() => import('./corners/CornersPage.tsx'))
const ShapesPage = lazy(() => import('./shapes/ShapesPage.tsx'))
const TesujiPage = lazy(() => import('./tesuji/TesujiPage.tsx'))
const WherePage = lazy(() => import('./where/WherePage.tsx'))
const AttackPage = lazy(() => import('./attack/AttackPage.tsx'))
const EndgamePage = lazy(() => import('./endgame/EndgamePage.tsx'))
const PAGES = {
  lines: CornersPage,
  shapes: ShapesPage,
  tesuji: TesujiPage,
  where: WherePage,
  attack: AttackPage,
  endgame: EndgamePage,
}

/** lesson из адреса: занятие или курс. Незнакомое открывает оглавление первого курса. */
export function CourseScreen({ lesson }: { lesson?: string | undefined }) {
  const { course, at } = findPlace(lesson)
  if (at >= 0 && course.kind !== 'reading') {
    const StepsPage = PAGES[course.kind]
    return (
      <Page className={cx(styles['course'], styles['wide'])}>
        <Suspense fallback={null}>
          <StepsPage course={course} id={lesson!} />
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
      <Back to={toKnowledge()} label={t('Знания')} />
      <header className={styles['intro']}>
        <h1>{t(course.title)}</h1>
        <p>{t(course.about)}</p>
      </header>
      <Card>
        <Lessons course={course} />
        <CourseSource kind={course.kind} />
      </Card>
      <NextLesson course={course} />
    </>
  )
}
