// Черновик раздела «Знания»: сверху курсы досками, под ними полка со справочником и записками.
// Живёт во вкладке «Разработка». Понравится, займёт место «Книги».
import { CornerArt } from '@tropa/board'
import { manualIndex } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { cx } from '@tropa/ui'
import { type CSSProperties, type ReactNode, useState } from 'react'
import { artUrl, getSaved, type Saved } from '../../../model/index.ts'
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
  return (
    <div className={styles['knowledge']}>
      <h1 className={book['hidden']}>Знания</h1>
      <section>
        <h2>{t('Курсы')}</h2>
        <ul className={styles['courses']}>
          {courses(state).map((course) => (
            <Course key={course.id} {...course} />
          ))}
        </ul>
      </section>
      <Shelf name="Под рукой" props={['p-stack', 'p-cat']}>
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
      </Shelf>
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

/** props: предметы на свободных местах. На телефоне их нет, там две книги занимают всю полку. */
const Shelf = ({ name, props, children }: { name: string; props: string[]; children: ReactNode }) => (
  <section>
    <h2>{name}</h2>
    <ul className={styles['shelf']}>
      {children}
      {props.map((prop) => (
        <li key={prop} className={styles['prop']} aria-hidden="true">
          <img src={artUrl(prop)} alt="" />
        </li>
      ))}
    </ul>
  </section>
)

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
