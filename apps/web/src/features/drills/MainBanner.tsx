import { MiniBoard } from '@tropa/board'
import { useI18n } from '@tropa/i18n'
import { Banner, Button } from '@tropa/ui'
import { go, open } from '../../nav/index.ts'
import type { MainThing } from './choose-main.ts'
import type { NextLesson } from './next-lesson.ts'
import styles from './DrillsScreen.module.css'

export function MainBanner({ main }: { main: MainThing }) {
  const start = () => (main.start ? open(main.start) : go({ screen: 'trail' }))
  return (
    <Banner className={styles['main']}>
      <div>
        <h1>{main.title}</h1>
        <p>{main.text}</p>
        <div className={styles['buttons']}>
          <Button variant="primary" onClick={start}>
            {main.label}
          </Button>
          {main.repeat && <Button onClick={() => open({ kind: 'mistakes' })}>{main.repeat}</Button>}
        </div>
      </div>
      {main.pile.length > 0 && (
        <div className={styles['pile']}>
          {main.pile.map((position, i) => (
            <MiniBoard key={i} position={position} size={148} />
          ))}
        </div>
      )}
    </Banner>
  )
}

/** Что даст следующий урок: тихая строка под главным делом. */
export function NextLessonRow({ lesson }: { lesson: NextLesson }) {
  const { t } = useI18n()
  const start = () => (lesson.steps ? go({ screen: 'trail' }) : open({ kind: 'step', step: lesson.id }))
  return (
    <section className={styles['soon']}>
      <i>{lesson.number}</i>
      <div>
        <p className={styles['when']}>{lesson.when}</p>
        <h2>{lesson.title}</h2>
        <p>{lesson.gift}</p>
      </div>
      <Button onClick={start}>{lesson.steps ? t('На тропу') : t('Начать урок')}</Button>
    </section>
  )
}
