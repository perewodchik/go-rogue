import { MiniBoard } from '@tropa/board'
import { useI18n } from '@tropa/i18n'
import { ButtonLink } from '@tropa/ui'
import { useSaved } from '../../model/index.ts'
import { LESSONS } from './lessons/index.ts'
import { toCourse } from './links.ts'
import { framesOf } from './positions.ts'
import { isPassed, nextIn } from './progress.ts'
import styles from './CourseCard.module.css'

const PICTURE = { size: 19, ...framesOf('Q16 D16 Q4 D4 F17 C14 K17')[0]! }

/** Курс на странице «Задачи»: о чём он и сколько пройдено. */
export function CourseCard() {
  const { t } = useI18n()
  const state = useSaved()
  const passed = LESSONS.filter((lesson) => isPassed(state, lesson)).length
  const next = nextIn(state)
  const label = !next ? t('Открыть курс') : passed ? t('Продолжить курс') : t('Начать курс')
  return (
    <section className={styles['card']}>
      <MiniBoard position={PICTURE} size={132} />
      <div>
        <h3>{t('Первые 20 ходов')}</h3>
        <p>{t('Как начать партию на большой доске. Шесть занятий, в каждом теория и практика.')}</p>
        <small>{t('Пройдено занятий: {k} из {n}', { k: passed, n: LESSONS.length })}</small>
      </div>
      <ButtonLink {...toCourse(passed && next ? next.id : undefined)}>{label}</ButtonLink>
    </section>
  )
}
