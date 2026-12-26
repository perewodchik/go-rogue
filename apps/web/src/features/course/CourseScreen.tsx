// Курс «Первые 20 ходов»: оглавление, а по адресу занятия само занятие.
import { useI18n } from '@tropa/i18n'
import { Card, Icon, Page } from '@tropa/ui'
import { useMedia } from '../../platform/index.ts'
import { LessonPage } from './LessonPage.tsx'
import { Lessons, NextLesson } from './Lessons.tsx'
import { LESSONS } from './lessons/index.ts'
import { toDrills } from './links.ts'
import { Source, SourceTip } from './Source.tsx'
import styles from './course.module.css'

/** lesson из адреса. Незнакомое открывает оглавление. */
export function CourseScreen({ lesson }: { lesson?: string | undefined }) {
  const at = LESSONS.findIndex(({ id }) => id === lesson)
  return <Page className={styles['course']}>{at < 0 ? <Contents /> : <LessonPage at={at} />}</Page>
}

function Contents() {
  const { t } = useI18n()
  const isPhone = useMedia('(max-width: 760px)')
  return (
    <>
      <a className={styles['back']} {...toDrills()}>
        <Icon name="stepBack" />
        {t('Задачи')}
      </a>
      <header className={styles['intro']}>
        <h1>{t('Первые 20 ходов')}</h1>
        <p>{t('Как начать партию на большой доске. Шесть занятий, в каждом теория и практика.')}</p>
      </header>
      <Card>
        <Lessons />
        {isPhone && <SourceTip />}
      </Card>
      {!isPhone && <Source />}
      <NextLesson />
    </>
  )
}
