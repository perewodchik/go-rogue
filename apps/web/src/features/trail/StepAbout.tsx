import { findLesson, people, type PersonId, stories } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { cx, Portrait } from '@tropa/ui'
import { faceOf, type RouteStep, stepTitle } from '../../model/index.ts'
import styles from './StepAbout.module.css'

/** Что внутри шага: чему научит урок, как играет соперник, кто в сцене. */
export function StepAbout({ step }: { step: RouteStep }) {
  const { t } = useI18n()
  if (step.kind === 'lesson') {
    const lesson = findLesson(step.id)!
    return (
      <>
        <h3>{t(stepTitle(step))}</h3>
        <p className={styles['soft']}>{t(lesson.skill)}</p>
        {lesson.sources.length > 0 && (
          <p className={styles['small']}>
            {lesson.sources
              .map((s) => (/^[A-Za-z0-9/%_-]+$/.test(s) ? decodeURIComponent(s) : t(s)))
              .join(' · ')}
          </p>
        )}
      </>
    )
  }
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
