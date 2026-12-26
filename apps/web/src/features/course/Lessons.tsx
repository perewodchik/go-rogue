// Список занятий: на компьютере карточки, на телефоне путь сверху вниз. Слова видны сразу у всех.
import { useI18n } from '@tropa/i18n'
import { ButtonLink, cx, Icon } from '@tropa/ui'
import { useSaved } from '../../model/index.ts'
import { LESSONS } from './lessons/index.ts'
import { toCourse } from './links.ts'
import { isPassed, nextIn } from './progress.ts'
import styles from './Lessons.module.css'

export function Lessons() {
  const { t } = useI18n()
  const state = useSaved()
  const next = nextIn(state)
  return (
    <ol className={styles['list']}>
      {LESSONS.map((lesson, i) => {
        const passed = isPassed(state, lesson)
        return (
          <li key={lesson.id} className={cx(passed && styles['done'], lesson === next && styles['now'])}>
            <a {...toCourse(lesson.id)}>
              {passed ? (
                <i role="img" aria-label={t('Пройдено')}>
                  <Icon name="tick" />
                </i>
              ) : (
                <i>{i + 1}</i>
              )}
              <span>
                <b>{t(lesson.title)}</b>
                {t(lesson.about)}
              </span>
            </a>
          </li>
        )
      })}
    </ol>
  )
}

/** Кнопка следующего занятия. Она только на телефоне: лежит у нижнего меню, под большим пальцем. */
export function NextLesson() {
  const { t } = useI18n()
  const state = useSaved()
  const next = nextIn(state)
  if (!next) return null
  return (
    <div className={styles['next']}>
      <ButtonLink variant="primary" {...toCourse(next.id)}>
        {next === LESSONS[0] ? t('Начать курс') : t('Продолжить курс')}
      </ButtonLink>
    </div>
  )
}
