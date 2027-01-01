import { findLesson, people, type PersonId, stories } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { cx, Portrait } from '@tropa/ui'
import { EXAM, faceOf, type RouteStep, stepTitle } from '../../model/index.ts'
import { termFor } from './stops.ts'
import { tasksText } from './texts.ts'
import styles from './StepAbout.module.css'

/** Что внутри шага: чему научит урок, как играет соперник, кто в сцене. */
export function StepAbout({ step }: { step: RouteStep }) {
  const i18n = useI18n()
  const { t } = i18n
  if (step.kind === 'lesson') {
    const lesson = findLesson(step.id)!
    const term = termFor(step.id, i18n)
    return (
      <>
        <h3>{t(stepTitle(step))}</h3>
        {term && <p className={styles['small']}>{term}</p>}
        <p className={styles['soft']}>{t(lesson.skill)}</p>
      </>
    )
  }
  if (step.kind === 'tasks' && step.exam) return <ExamAbout title={step.title} />
  if (step.kind === 'tasks')
    return (
      <>
        <h3>{t(step.title)}</h3>
        <p className={styles['small']}>{tasksText(step.tasks.length, i18n)}</p>
        <p>
          {step.practice
            ? t('Новые задачи на то, что уже прошли. Белые отвечают на каждый ход.')
            : t('Закрепим то, что уже прошли.')}
        </p>
      </>
    )
  if (step.kind === 'story')
    return (
      <div className={styles['row']}>
        <div className={cx(styles['faces'], castOf(step.id).length > 3 && styles['crowd'])}>
          {castOf(step.id).map((who) => (
            <Portrait key={who} {...faceOf(who)} className={styles['face']} />
          ))}
        </div>
        <h3>{t(step.title)}</h3>
      </div>
    )
  const { name, role, style } = people[step.rival]
  return (
    <>
      <div className={styles['row']}>
        <Portrait {...faceOf(step.rival)} className={styles['face']} />
        <div>
          <h3>{t(name)}</h3>
          <p className={styles['small']}>{t(role)}</p>
        </div>
      </div>
      <p>
        {step.first ? t('Побеждает тот, кто первым снимет камень.') : `${t(style)}.`}
        {step.boss && ` ${t('До двух побед, без подсказок.')}`}
      </p>
    </>
  )
}
const castOf = (story: string): PersonId[] => [...new Set(stories[story]!.lines.map(({ who }) => who))]

function ExamAbout({ title }: { title: string }) {
  const { t } = useI18n()
  const { tasks, theory, pass } = EXAM
  return (
    <>
      <h3>{t(title)}</h3>
      <p className={styles['small']}>{t('{a} задач и {b} вопроса', { a: tasks, b: theory })}</p>
      <p>
        {t(
          'Проверим, что запомнилось из главы. Считаем первый ответ, для сдачи хватит {a} задач и {b} вопросов.',
          {
            a: pass.tasks,
            b: pass.theory,
          },
        )}
      </p>
    </>
  )
}
