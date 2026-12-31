import type { Lesson, Topic } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { cx, Icon } from '@tropa/ui'
import { EXAM, type Verdict } from '../../model/index.ts'
import styles from './lesson.module.css'

export interface WeakTopic {
  topic: Topic
  /** С какого урока её повторить. */
  lesson: Lesson
}
interface ExamSummaryProps {
  verdict: Verdict
  weak: WeakTopic[]
  onLearn(lesson: string): void
}

/** Итог экзамена: сколько верно с первого раза и что повторить. */
export function ExamSummary({ verdict, weak, onLearn }: ExamSummaryProps) {
  const { t } = useI18n()
  const scores = [
    { name: t('Задачи'), got: verdict.tasks, all: EXAM.tasks, need: EXAM.pass.tasks },
    { name: t('Теория'), got: verdict.theory, all: EXAM.theory, need: EXAM.pass.theory },
  ]
  return (
    <>
      <dl className={styles['scores']}>
        {scores.map(({ name, got, all, need }) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>
              {t('{a} из {n}', { a: got, n: all })}
              {got < need && <small>{t('нужно {n}', { n: need })}</small>}
            </dd>
          </div>
        ))}
      </dl>
      {weak.length > 0 && (
        <ul className={cx(styles['mixed'], styles['weak'])} aria-label={t('Что повторить')}>
          {weak.map(({ topic, lesson }) => (
            <li key={topic.id}>
              <button type="button" onClick={() => onLearn(lesson.id)}>
                <b>{t(topic.title)}</b>
                <small>{t('Повторить урок «{t}»', { t: t(lesson.title) })}</small>
                <Icon name="next" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
