// Все записки на одной странице: глава это район, у района своя верёвка и свои цвета.
import { personByName, people } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { cx, Icon } from '@tropa/ui'
import { useLayoutEffect, useRef } from 'react'
import { artUrl, type Saved } from '../../../model/index.ts'
import book from '../Book.module.css'
import { collected, colorOf, isFresh } from '../notes/collected.ts'
import type { DraftChapter } from './draft-chapters.ts'
import { Garland, type Hung } from './Garland.tsx'
import { EmptyCard, NoteCard } from './NoteCard.tsx'
import { Themed } from './Themed.tsx'
import styles from './Wall.module.css'

const LAST_CHAPTER = 7
/** Где остановились: из записки возвращаемся к тому же листку. */
let lastTop = 0

export function Wall({ chapters, state }: { chapters: DraftChapter[]; state: Saved }) {
  const { t } = useI18n()
  const place = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const page = place.current!.closest('main')!
    // Верёвки меряют свою ширину и вешают листки сразу после этого.
    const frame = requestAnimationFrame(() => (page.scrollTop = lastTop))
    const remember = () => (lastTop = page.scrollTop)
    page.addEventListener('scroll', remember)
    return () => {
      cancelAnimationFrame(frame)
      page.removeEventListener('scroll', remember)
    }
  }, [])
  const count = collected(state).length
  const near = chapters.filter(({ isReached }) => isReached)
  const far = chapters.filter(({ isReached }) => !isReached)
  return (
    <div ref={place} className={styles['wall']}>
      <header>
        <h1>{t('Записки')}</h1>
        <p>
          {count
            ? t('Собрана {n} записка|Собрано {n} записки|Собрано {n} записок', { n: count })
            : t(
                'Здесь появятся записки. Их отдают соперники после партии, и после победы, и после поражения.',
              )}
        </p>
      </header>
      {near.map((chapter) => (
        <Chapter key={chapter.no} chapter={chapter} state={state} />
      ))}
      <ul className={styles['far']}>
        {far.map(({ no, name, district }) => (
          <li key={no}>
            <img src={artUrl(district.picture)} alt="" />
            <span>
              <b>{t(name)}</b>
              <small>
                {no === LAST_CHAPTER
                  ? t('Вторая часть салона откроется после экзамена на 4 кю.')
                  : t('Глава откроется, когда вы дойдёте до этого района.')}
              </small>
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Chapter({ chapter, state }: { chapter: DraftChapter; state: Saved }) {
  const { t } = useI18n()
  const { name, district, all, have } = chapter
  const items: Hung[] = [
    ...have.map((note) => ({
      key: note.id,
      color: colorOf(note),
      sheet: <NoteCard note={note} isFresh={isFresh(state, note)} />,
    })),
    ...waiting(chapter).map(([who, count]) => ({
      key: who,
      color: people[personByName(who)!].color,
      sheet: <EmptyCard who={who} count={count} />,
    })),
  ]
  const isFull = have.length === all.length
  return (
    <Themed district={district} className={styles['chapter']} aria-label={t(name)}>
      <div className={styles['place']}>
        <img src={artUrl(district.picture)} alt="" />
        <h2>{t(name)}</h2>
        <p className={cx(isFull && styles['full'])}>
          {isFull && <Icon name="tick" />}
          {isFull
            ? t('Глава собрана')
            : t('{k} из {n} записки|{k} из {n} записок|{k} из {n} записок', {
                k: have.length,
                n: all.length,
              })}
        </p>
        {!isFull && (
          <p className={cx(book['hint'], styles['how'])}>
            {t('Записку отдают после партии, и после победы, и после поражения.')}
          </p>
        )}
      </div>
      <Garland items={items} label={t(name)} />
    </Themed>
  )
}

/** У кого записки главы ещё лежат и сколько их. */
function waiting({ all, have }: DraftChapter): [who: string, count: number][] {
  const left = new Map<string, number>()
  for (const { giver } of all.filter((note) => !have.includes(note)))
    left.set(giver, (left.get(giver) ?? 0) + 1)
  return [...left]
}
