// Полка: слева записки, справа учебник. Главная кнопка у той книги, которую читали последней.
import { manualIndex } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { ButtonLink, cx, Icon } from '@tropa/ui'
import { type ReactNode, useState } from 'react'
import { artUrl, getSaved } from '../../../model/index.ts'
import book from '../Book.module.css'
import { type linkTo, toNote, toPage } from '../links.ts'
import { collected, colorOf, isFresh, numberOf } from '../notes/collected.ts'
import { ManualCover, NotesCover } from './covers.tsx'
import styles from './Shelf.module.css'

const PAGES = Object.keys(manualIndex)
type Link = ReturnType<typeof linkTo>

export function Shelf() {
  const { t } = useI18n()
  const [state] = useState(getSaved)
  const have = collected(state)
  const note = have.find(({ title }) => title === state.book?.note)
  const page = manualIndex[state.book?.page ?? '']
  const fresh = have.filter((note) => isFresh(state, note)).length
  const read = PAGES.filter((id) => state.read[`manual/${id}`]).length
  const isNotesMain = state.book?.last === 'notes' && !!note
  return (
    <div className={cx(book['book'], styles['shelf'])}>
      <h1 className={book['hidden']}>{t('Книги')}</h1>
      <Volume
        name={t('Записки')}
        about={t('Истории, термины и находки. Страницы отдают соперники после партий.')}
        cover={<NotesCover slips={have.slice(-12).map(colorOf)} />}
        prop="p-stack"
        all={toNote()}
        facts={[
          have.length
            ? t('Собрана {n} записка|Собрано {n} записки|Собрано {n} записок', { n: have.length })
            : t('Пока ни одной записки'),
          fresh ? t('{n} ещё не прочитана|{n} ещё не прочитаны|{n} ещё не прочитаны', { n: fresh }) : '',
        ]}
        bookmark={note && { title: note.title, link: toNote(numberOf(note)), all: t('Все записки') }}
        isMain={isNotesMain}
      />
      <Volume
        name={t('Учебник')}
        about={t('Приёмы, группы и план партии. Открыт весь, начинать можно с любой страницы.')}
        cover={<ManualCover hasBookmark={!!page} />}
        prop="p-cat"
        all={toPage()}
        facts={[
          read
            ? t('Прочитано {k} из {n} страницы|Прочитано {k} из {n} страниц|Прочитано {k} из {n} страниц', {
                k: read,
                n: PAGES.length,
              })
            : t('{n} страница|{n} страницы|{n} страниц', { n: PAGES.length }),
        ]}
        bookmark={page && { title: page.title, link: toPage(state.book!.page), all: t('Оглавление') }}
        isMain={!isNotesMain}
        isManual
      />
    </div>
  )
}

interface VolumeProps {
  name: string
  about: string
  cover: ReactNode
  /** Предмет, который стоит рядом с книгой. */
  prop: string
  facts: string[]
  all: Link
  bookmark?: { title: string; link: Link; all: string } | undefined
  isMain: boolean
  isManual?: boolean
}
function Volume({ name, about, cover, prop, facts, all, bookmark, isMain, isManual }: VolumeProps) {
  const { t } = useI18n()
  const variant = isMain ? 'primary' : 'secondary'
  const look = isMain ? undefined : styles['other']
  return (
    <section className={styles['one']} data-book={isManual ? 'manual' : 'notes'}>
      <div className={styles['stand']}>
        <a className={styles['cover']} {...all} tabIndex={-1} aria-hidden="true">
          {cover}
          <b>{name}</b>
        </a>
        <img className={styles['prop']} src={artUrl(prop)} alt="" />
      </div>
      <div className={styles['tag']}>
        <h2>{name}</h2>
        <p>{about}</p>
        <ul>
          {facts.filter(Boolean).map((fact) => (
            <li key={fact}>{fact}</li>
          ))}
          {bookmark && (
            <li className={styles['bookmark']}>
              <Icon name="bookmark" />
              <span>{t('Закладка: «{t}»', { t: t(bookmark.title) })}</span>
            </li>
          )}
        </ul>
        <div className={styles['actions']}>
          <ButtonLink variant={variant} className={look} {...(bookmark?.link ?? all)}>
            {bookmark ? t('Читать дальше') : t('Открыть')}
          </ButtonLink>
          {bookmark && (
            <ButtonLink className={styles['other']} {...all}>
              {bookmark.all}
            </ButtonLink>
          )}
        </div>
      </div>
    </section>
  )
}
