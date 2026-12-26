// Список занятий. На телефоне видны только номера, а слова одного, которое выбрали.
import { useI18n } from '@tropa/i18n'
import { ButtonLink, cx, Icon } from '@tropa/ui'
import { useState } from 'react'
import { useSaved } from '../../model/index.ts'
import { useMedia } from '../../platform/index.ts'
import { LESSONS } from './lessons/index.ts'
import { toCourse } from './links.ts'
import { isPassed, nextIn } from './progress.ts'
import styles from './Lessons.module.css'

export const Lessons = () => (useMedia('(max-width: 760px)') ? <Numbers /> : <Cards />)

function Cards() {
  const { t } = useI18n()
  const state = useSaved()
  const next = nextIn(state)
  return (
    <ol className={styles['cards']}>
      {LESSONS.map((lesson, i) => {
        const passed = isPassed(state, lesson)
        return (
          <li key={lesson.id}>
            <a
              className={cx(passed && styles['done'], lesson === next && styles['now'])}
              {...toCourse(lesson.id)}
            >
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

function Numbers() {
  const { t } = useI18n()
  const state = useSaved()
  const [picked, pick] = useState(() => nextIn(state) ?? LESSONS[0]!)
  return (
    <>
      <ol className={styles['numbers']}>
        {LESSONS.map((lesson, i) => {
          const passed = isPassed(state, lesson)
          const name = t('Занятие {n}', { n: i + 1 })
          return (
            <li key={lesson.id}>
              <button
                type="button"
                aria-pressed={lesson === picked}
                aria-label={passed ? `${name}. ${t('Пройдено')}` : name}
                className={cx(passed && styles['done'], lesson === picked && styles['now'])}
                onClick={() => pick(lesson)}
              >
                {i + 1}
              </button>
            </li>
          )
        })}
      </ol>
      <div className={styles['words']}>
        <h3>{t(picked.title)}</h3>
        <p>{t(picked.about)}</p>
        <ButtonLink variant="primary" {...toCourse(picked.id)}>
          {t('Открыть занятие')}
        </ButtonLink>
      </div>
    </>
  )
}
