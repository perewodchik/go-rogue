// Начало главы: картинка района, название, сколько собрано и у кого остальное.
import { personByName } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { ButtonLink, cx, Icon, Portrait } from '@tropa/ui'
import type { ReactNode } from 'react'
import { artUrl, faceOf } from '../../../model/index.ts'
import book from '../Book.module.css'
import { linkTo } from '../links.ts'
import styles from './Chapter.module.css'
import { chapters, type OpenNotes } from './chapters.ts'
import { remainingAt } from './remaining.ts'

const LAST_CHAPTER = 6

export function ChapterFace({ open, children }: { open: OpenNotes; children: ReactNode }) {
  const { t } = useI18n()
  const { chapter, reached, all, have } = open
  const { name, district, still } = chapters[chapter]!
  const isFar = chapter > reached
  const about = () => {
    if (isFar)
      return chapter === LAST_CHAPTER
        ? t('Вторая часть салона откроется после экзамена на 4 кю.')
        : t('Глава откроется, когда вы дойдёте до этого района.')
    const count = { k: have.length, n: all.length }
    return t('{k} из {n} записки|{k} из {n} записок|{k} из {n} записок', count)
  }
  return (
    <section className={cx(book['scroll'], styles['face'], isFar && styles['far'])} data-scroll>
      <img className={styles['picture']} src={artUrl(district.picture)} alt="" />
      <div className={styles['about']}>
        <h1>{t(name)}</h1>
        <p className={cx(book['hint'], styles['count'])}>{about()}</p>
        {children}
      </div>
      <img className={styles['still']} src={artUrl(still)} alt="" />
    </section>
  )
}

/** У кого остальные записки главы. */
export function Remaining({ open: { all, have, chapter, reached } }: { open: OpenNotes }) {
  const i18n = useI18n()
  const { t } = i18n
  const left = new Map<string, number>()
  for (const note of all) if (!have.includes(note)) left.set(note.giver, (left.get(note.giver) ?? 0) + 1)
  if (!left.size)
    return (
      <>
        <p className={styles['full']}>
          <Icon name="tick" />
          {t('Глава собрана')}
        </p>
        <ul className={styles['rest']}>
          {[...new Set(all.map(({ giver }) => giver))].map((who) => (
            <li key={who}>
              <Portrait {...faceOf(personByName(who)!)} className={styles['who']} />
              <span>{t(who)}</span>
            </li>
          ))}
        </ul>
      </>
    )
  return (
    <>
      <ul className={styles['rest']}>
        {[...left].map(([who, n]) => (
          <li key={who}>
            <Portrait {...faceOf(personByName(who)!)} className={styles['who']} />
            <span>{remainingAt(who, n, i18n)}</span>
          </li>
        ))}
      </ul>
      {chapter <= reached && (
        <div className={styles['how']}>
          <p>{t('Записку отдают после партии, и после победы, и после поражения.')}</p>
          <ButtonLink {...linkTo({ screen: 'play' })}>{t('К соперникам')}</ButtonLink>
        </div>
      )}
    </>
  )
}
