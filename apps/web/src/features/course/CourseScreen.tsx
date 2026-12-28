// Курс: оглавление, а по адресу занятия само занятие.
import { useI18n } from '@tropa/i18n'
import { Card, Icon, Page } from '@tropa/ui'
import { type Course, findPlace } from './courses.ts'
import { LessonPage } from './LessonPage.tsx'
import { Lessons, NextLesson } from './Lessons.tsx'
import { toDrills } from './links.ts'
import { CourseSource } from './Source.tsx'
import styles from './course.module.css'

/** lesson из адреса: занятие или курс. Незнакомое открывает оглавление первого курса. */
export function CourseScreen({ lesson }: { lesson?: string | undefined }) {
  const { course, at } = findPlace(lesson)
  return (
    <Page className={styles['course']}>
      {at < 0 ? <Contents course={course} /> : <LessonPage course={course} at={at} />}
    </Page>
  )
}

function Contents({ course }: { course: Course }) {
  const { t } = useI18n()
  return (
    <>
      <a className={styles['back']} {...toDrills()}>
        <Icon name="stepBack" />
        {t('Задачи')}
      </a>
      <header className={styles['intro']}>
        <h1>{t(course.title)}</h1>
        <p>{t(course.about)}</p>
      </header>
      <Card>
        <Lessons course={course} />
        <CourseSource />
      </Card>
      <NextLesson course={course} />
    </>
  )
}
