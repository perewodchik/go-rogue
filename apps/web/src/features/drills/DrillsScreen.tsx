// Задачи. Сверху то, что нужно сейчас, и что даст следующий урок. Ниже темы, позиции и старые сборники.
import { districts, positions, problemCounts, route, topicGroups, topics } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { Columns, cx, Page } from '@tropa/ui'
import { type ReactNode, useState } from 'react'
import { getSaved, isDone, lessonOfPosition, type Saved } from '../../model/index.ts'
import { chooseMain } from './choose-main.ts'
import { MainBanner, NextLessonCard } from './MainBanner.tsx'
import { nextLesson } from './next-lesson.ts'
import { StonesLegend } from './StonesLegend.tsx'
import { PositionCard, TopicCard } from './TopicCard.tsx'
import styles from './DrillsScreen.module.css'

const COLUMNS = [
  [1100, 3],
  [680, 2],
] as const

/** courses: курсы другого экрана, их ставит app. */
export function DrillsScreen({ courses }: { courses: ReactNode }) {
  const { t } = useI18n()
  // Смесь выбирают один раз: пока человек смотрит на страницу, она не перемешивается.
  const [state] = useState(getSaved)
  const [main] = useState(() => chooseMain(state, Date.now()))
  const next = main.start && nextLesson(state)
  const groups = topicGroups.map((group) => (
    <section key={group.id} className={styles['group']}>
      <h3>{t(group.title)}</h3>
      <ul>
        {topics
          .filter((topic) => topic.group === group.id)
          .map((topic) => (
            <TopicCard key={topic.id} topic={topic} state={state} />
          ))}
      </ul>
    </section>
  ))
  return (
    <Page className={styles['drills']}>
      <div className={cx(styles['top'], !next && styles['alone'])}>
        <MainBanner main={main} />
        {next && <NextLessonCard lesson={next} />}
      </div>
      <h2>{t('Курсы')}</h2>
      {courses}
      <h2>{t('По темам')}</h2>
      <StonesLegend />
      <Columns widths={COLUMNS} items={groups} />
      <h2>{t('Доиграть позицию')}</h2>
      <Positions state={state} />
      <h2>{t('Старые сборники')}</h2>
      <Collections />
    </Page>
  )
}

/** Сначала открытые, потом по порядку тропы. */
function Positions({ state }: { state: Saved }) {
  const { t } = useI18n()
  const isOpen = (index: number) => isDone(state, lessonOfPosition(index)!)
  const place = (index: number) => route.findIndex((step) => step.id === lessonOfPosition(index))
  const near = positions
    .map((_, index) => index)
    .filter((index) => place(index) >= 0)
    .sort((a, b) => Number(isOpen(b)) - Number(isOpen(a)) || place(a) - place(b))
  const next = near.find((index) => !isOpen(index))
  const far = positions.length - near.length
  const d = t(districts.find(({ id }) => id === 'temple')!.name)
  return (
    <>
      <ul className={styles['positions']}>
        {near.map((index) => (
          <PositionCard key={index} index={index} state={state} far={!isOpen(index) && index !== next} />
        ))}
      </ul>
      {far > 0 && (
        <p className={styles['later']}>
          {t(
            'Ещё {n} позиция откроется в районе «{d}».|Ещё {n} позиции откроются в районе «{d}».|Ещё {n} позиций откроются в районе «{d}».',
            { n: far, d },
          )}
        </p>
      )}
    </>
  )
}

function Collections() {
  const { t } = useI18n()
  const books = [
    [t('Гокё Сюмё'), problemCounts['классика: Гокё Сюмё']!],
    [t('Сюаньсюань цицзин'), problemCounts['классика: Сюаньсюань цицзин']!],
    [t('Хацуёрон'), problemCounts['классика: Хацуёрон']!],
  ] as const
  const d = t(districts.find(({ id }) => id === 'salon')!.name)
  return (
    <section className={styles['books']}>
      <ul>
        {books.map(([name, n]) => (
          <li key={name}>
            <b>{name}</b>
            <span>{t('{n} задача|{n} задачи|{n} задач', { n })}</span>
          </li>
        ))}
      </ul>
      <p>{t('Откроются в районе «{d}»: они рассчитаны на первый дан.', { d })}</p>
    </section>
  )
}
