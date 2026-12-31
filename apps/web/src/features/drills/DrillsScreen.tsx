// Практика. Сверху одно главное дело и следующий урок строкой. Ниже сборники, курсы, темы и позиции.
import { topicGroups, topics } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { Page } from '@tropa/ui'
import { type ReactNode, useState } from 'react'
import { getSaved, skillOf } from '../../model/index.ts'
import { chooseMain } from './choose-main.ts'
import { Collections } from './Collections.tsx'
import { MainBanner, NextLessonRow } from './MainBanner.tsx'
import { nextLesson } from './next-lesson.ts'
import { Positions } from './Positions.tsx'
import { LaterGroups, TopicGroup } from './TopicGroup.tsx'
import styles from './DrillsScreen.module.css'

interface Shelves {
  /** Сборники на жизнь и смерть и курсы: их ставит app. */
  life: ReactNode
  courses: ReactNode
}
export function DrillsScreen({ life, courses }: Shelves) {
  const { t } = useI18n()
  // Смесь выбирают один раз: пока человек смотрит на страницу, она не перемешивается.
  const [state] = useState(getSaved)
  const [main] = useState(() => chooseMain(state))
  const next = main.start && nextLesson(state)
  const isOpen = (group: string) =>
    topics.some((topic) => topic.group === group && skillOf(state, topic).tasks.length > 0)
  const open = topicGroups.filter(({ id }) => isOpen(id))
  const later = topicGroups.filter(({ id }) => !isOpen(id))
  return (
    <Page className={styles['drills']}>
      <div className={styles['top']}>
        <MainBanner main={main} />
        {next && <NextLessonRow lesson={next} />}
      </div>
      <h2>{t('Сборники задач')}</h2>
      <div className={styles['rows']}>{life}</div>
      <h2>{t('Курсы')}</h2>
      {courses}
      <h2>{t('По темам')}</h2>
      <div className={styles['rows']}>
        {open.map((group) => (
          <TopicGroup key={group.id} group={group} state={state} />
        ))}
        {later.length > 0 && <LaterGroups groups={later} state={state} />}
      </div>
      <h2>{t('Партии и сборники')}</h2>
      <div className={styles['rows']}>
        <Positions state={state} />
        <Collections />
      </div>
    </Page>
  )
}
