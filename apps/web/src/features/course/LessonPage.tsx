import { useI18n } from '@tropa/i18n'
import { Banner, ButtonLink, Card, Icon } from '@tropa/ui'
import { contentsOf, type Course } from './courses.ts'
import { toCourse } from './links.ts'
import { Practice } from './Practice.tsx'
import { markPassed } from './progress.ts'
import { LessonSource } from './Source.tsx'
import { Theory } from './Theory.tsx'
import styles from './course.module.css'

/** Одно занятие: теория, практика, памятка и дорога дальше. */
export function LessonPage({ course, at }: { course: Course; at: number }) {
  const { t } = useI18n()
  const { lessons } = course
  const lesson = lessons[at]!
  const next = lessons[at + 1]
  return (
    <>
      <a className={styles['back']} {...toCourse(contentsOf(course))}>
        <Icon name="stepBack" />
        {t(course.title)}
      </a>
      <Card>
        <p className={styles['about']}>{t('Занятие {k} из {n}', { k: at + 1, n: lessons.length })}</p>
        <h1>{t(lesson.title)}</h1>
        <p className={styles['lead']}>{t(lesson.lead)}</p>
        <Theory lesson={lesson} />
      </Card>
      <Card>
        <h2>{t('Проверьте себя')}</h2>
        <p className={styles['about']}>{t('Ходов, которые можно сыграть, часто больше одного.')}</p>
        <Practice tasks={lesson.tasks} onDone={() => markPassed(lesson)} />
      </Card>
      <Card>
        <h2>{t('Памятка')}</h2>
        <p className={styles['about']}>
          {t('Вопросы для своей партии. Задавайте их по порядку, сверху вниз.')}
        </p>
        <ol className={styles['checks']}>
          {lesson.checks.map(([ask, answer]) => (
            <li key={ask}>
              <b>{t(ask)}</b>
              <p>{t(answer)}</p>
            </li>
          ))}
        </ol>
        <LessonSource articles={lesson.articles} />
      </Card>
      <Banner>
        <div>
          <h2>{next ? t('Дальше: {l}', { l: t(next.title) }) : t('Это последнее занятие')}</h2>
          <p>
            {next ? t(next.about) : t('Теперь сыграйте свою партию на большой доске и разберите её начало.')}
          </p>
        </div>
        <ButtonLink variant="primary" {...toCourse(next ? next.id : contentsOf(course))}>
          {next ? t('Занятие {n}', { n: at + 2 }) : t('К списку занятий')}
        </ButtonLink>
      </Banner>
    </>
  )
}
