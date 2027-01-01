// Черновик раздела «Знания»: комната с окном. В окне место, до которого дошли по тропе, на подоконнике
// справочник и записки, ниже курсы.
// Живёт во вкладке «Разработка». Понравится, займёт место «Книги».
import { CornerArt } from '@tropa/board'
import { manualIndex } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { cx, findTheme } from '@tropa/ui'
import { type CSSProperties, type ReactNode, useState } from 'react'
import {
  artUrl,
  currentDistrict,
  getSaved,
  type Saved,
  trailTheme,
  useIsNight,
} from '../../../model/index.ts'
import book from '../Book.module.css'
import { type linkTo, toNote, toPage } from '../links.ts'
import { collected, colorOf } from '../notes/collected.ts'
import { ManualCover, NotesCover } from '../shelf/covers.tsx'
import styles from './KnowledgeDraft.module.css'
import { LOOKS } from './looks.ts'

interface CourseInfo {
  id: string
  title: string
  about: string
  done: number
  of: number
  link: ReturnType<typeof linkTo>
}
/** courses: карточки курсов. Их собирает app. */
export default function KnowledgeDraft({ courses }: { courses(state: Saved): CourseInfo[] }) {
  const { t } = useI18n()
  const [state] = useState(getSaved)
  const district = currentDistrict(state)
  const theme = trailTheme(district.id, useIsNight())
  return (
    <div className={styles['knowledge']}>
      <h1 className={book['hidden']}>Знания</h1>
      <section className={styles['view']} aria-label="Книги">
        <div
          className={styles['window']}
          data-dusk={theme.dusk ? true : undefined}
          style={{ '--dusk': theme.dusk, '--land': findTheme(district.id).colors.ground } as CSSProperties}
        >
          <img src={artUrl(district.picture)} alt="" />
        </div>
        <ul className={styles['sill']}>
          <Book
            name="Справочник"
            about="Приёмы, группы и план партии"
            cover={<ManualCover hasBookmark={!!manualIndex[state.book?.page ?? '']} />}
            link={toPage()}
          />
          <Book
            name={t('Записки')}
            about="Истории и находки от соперников"
            cover={<NotesCover slips={collected(state).slice(-12).map(colorOf)} />}
            link={toNote()}
            isLight
          />
          <li className={styles['cat']} aria-hidden="true">
            <img src={artUrl('p-cat')} alt="" />
          </li>
        </ul>
      </section>
      <section>
        <h2>{t('Курсы')}</h2>
        <ul className={styles['courses']}>
          {courses(state).map((course) => (
            <Course key={course.id} {...course} />
          ))}
        </ul>
      </section>
    </div>
  )
}

/** Коврик с доской. Под названием камни по числу занятий: пройденные стоят, остальные только намечены. */
function Course({ id, title, about, done, of, link }: CourseInfo) {
  const { t } = useI18n()
  const look = LOOKS[id]!
  return (
    <li>
      <a
        className={cx(styles['course'], look.isLight && styles['light'])}
        style={{ '--mat': look.cloth } as CSSProperties}
        title={t(about)}
        {...link}
      >
        <b>{t(title)}</b>
        <span className={book['hidden']}>{t('Пройдено занятий: {k} из {n}', { k: done, n: of })}</span>
        <span className={styles['lessons']} aria-hidden="true">
          {Array.from({ length: of }, (_, i) => (
            <i key={i} data-done={i < done || undefined} />
          ))}
        </span>
        <CornerArt figure={look} />
      </a>
    </li>
  )
}

interface BookProps {
  name: string
  /** Подсказка при наведении. */
  about: string
  cover: ReactNode
  link: ReturnType<typeof linkTo>
  isLight?: boolean | undefined
}
const Book = ({ name, about, cover, link, isLight }: BookProps) => (
  <li>
    <a className={styles['book']} data-light={isLight || undefined} title={about} {...link}>
      {cover}
      <b>{name}</b>
    </a>
  </li>
)
