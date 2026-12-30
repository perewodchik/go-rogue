// Полка курсов на странице «Практика». Один курс занимает всю строку, несколько стоят одинаковыми карточками.
import { MiniBoard } from '@tropa/board'
import { useI18n } from '@tropa/i18n'
import { ButtonLink, cx, Meter } from '@tropa/ui'
import { useSaved } from '../../model/index.ts'
import { RecallCard } from './corners/RecallCard.tsx'
import { contentsOf, type Course, COURSES } from './courses.ts'
import { goCourse, toCourse } from './links.ts'
import { framesOf } from './positions.ts'
import { nextIn, passedIn } from './progress.ts'
import styles from './CourseShelf.module.css'

export function CourseShelf({ courses = COURSES }: { courses?: readonly Course[] }) {
  const { t } = useI18n()
  const sections = [...new Set(courses.map(({ section }) => section))]
  return (
    <div className={styles['courses']}>
      <RecallCard />
      {sections.map((section) => {
        const own = courses.filter((course) => course.section === section)
        return (
          <section key={section} className={styles['section']}>
            {sections.length > 1 && <h3>{t(section)}</h3>}
            <ul className={cx(styles['shelf'], own.length === 1 && styles['single'])}>
              {own.map((course) => (
                <CourseCard key={course.id} course={course} />
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}

/** О чём курс и сколько пройдено. Вся карточка ведёт к списку занятий, кнопка сразу к следующему. */
function CourseCard({ course }: { course: Course }) {
  const { t } = useI18n()
  const state = useSaved()
  const passed = passedIn(state, course)
  const next = nextIn(state, course)
  const label = !next ? t('Открыть курс') : passed ? t('Продолжить курс') : t('Начать курс')
  const all = course.lessons.length
  return (
    <li className={styles['card']}>
      <MiniBoard position={{ size: 19, ...framesOf(course.picture)[0]! }} size={112} />
      <div className={styles['words']}>
        <h4>
          <button onClick={() => goCourse(contentsOf(course))}>{t(course.title)}</button>
        </h4>
        <p>{t(course.about)}</p>
      </div>
      <div className={styles['progress']}>
        <Meter done={passed} of={all} />
        <small>{t('Пройдено занятий: {k} из {n}', { k: passed, n: all })}</small>
      </div>
      <ButtonLink {...toCourse(passed && next ? next.id : contentsOf(course))}>{label}</ButtonLink>
    </li>
  )
}
