// Все записки на одной странице: каждая глава сворачивается, как группы тем в «Практике».
import type { Note } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { cx, Icon } from '@tropa/ui'
import { type ReactNode, useId, useLayoutEffect, useRef, useState } from 'react'
import { artUrl, type Saved } from '../../../model/index.ts'
import { readJson, writeJson } from '../../../platform/index.ts'
import { collected, isFresh } from '../notes/collected.ts'
import { type DraftChapter, openBookNote } from './draft-chapters.ts'
import { LockedCard, NoteCard } from './NoteCard.tsx'
import { Themed } from './Themed.tsx'
import styles from './Wall.module.css'

const LAST_CHAPTER = 7
/** Какие главы записок свёрнуты, помнит этот браузер. */
const FOLDED_KEY = 'tropa.notes.folded'
const foldedNow = (): number[] => {
  const known = readJson<unknown>(FOLDED_KEY)
  return Array.isArray(known) ? known.filter((no): no is number => typeof no === 'number') : []
}
/** Где остановились: из записки возвращаемся к тому же месту. */
let lastTop = 0

interface WallProps {
  chapters: DraftChapter[]
  state: Saved
  back?: ReactNode
  onOpen?: (note?: Note) => void
}

export function Wall({ chapters, state, back, onOpen = openBookNote }: WallProps) {
  const { t } = useI18n()
  const place = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const page = place.current!.closest('main')!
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
      {back && <div className={styles['back']}>{back}</div>}
      <header>
        <h1>{t('Записки')}</h1>
        <p>
          {count
            ? t('Собрана {n} записка|Собрано {n} записки|Собрано {n} записок', { n: count })
            : t('Здесь появятся записки. Их отдают соперники, когда вы побеждаете.')}
        </p>
      </header>
      {near.map((chapter) => (
        <Chapter key={chapter.no} chapter={chapter} state={state} onOpen={onOpen} />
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

function Chapter(props: { chapter: DraftChapter; state: Saved; onOpen(note: Note): void }) {
  const { chapter, state, onOpen } = props
  const { t } = useI18n()
  const { no, name, district, all, have } = chapter
  const [isOpen, setIsOpen] = useState(() => !foldedNow().includes(no))
  const body = useId()
  const left = waiting(chapter)
  const toggle = () => {
    const others = foldedNow().filter((id) => id !== no)
    writeJson(FOLDED_KEY, isOpen ? [...others, no] : others)
    setIsOpen(!isOpen)
  }
  return (
    <Themed
      district={district}
      className={cx(styles['chapter'], isOpen && styles['open'])}
      aria-label={t(name)}
    >
      <h2>
        <button type="button" aria-expanded={isOpen} aria-controls={body} onClick={toggle}>
          <img src={artUrl(district.picture)} alt="" />
          <span className={styles['title']}>{t(name)}</span>
          <ChapterCount have={have.length} all={all.length} />
          <span className={styles['chevron']} aria-hidden="true">
            <Icon name="next" />
          </span>
        </button>
      </h2>
      <div id={body} className={styles['fold']} inert={!isOpen}>
        <div className={styles['inner']}>
          {(have.length > 0 || left.length > 0) && (
            <ul className={styles['cards']} aria-label={t(name)}>
              {have.map((note) => (
                <li key={note.id}>
                  <NoteCard note={note} isFresh={isFresh(state, note)} onOpen={onOpen} />
                </li>
              ))}
              {left.map(([who, count]) => (
                <li key={who}>
                  <LockedCard who={who} count={count} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Themed>
  )
}

function ChapterCount({ have, all }: { have: number; all: number }) {
  const { t } = useI18n()
  const isFull = have === all
  return (
    <small className={cx(isFull && styles['full'])} aria-label={isFull ? t('Глава собрана') : undefined}>
      {isFull ? (
        <>
          <Icon name="tick" />
          <span className={styles['wide']}>{t('Глава собрана')}</span>
        </>
      ) : (
        <>
          <span className={styles['wide']}>
            {t('{k} из {n} записки|{k} из {n} записок|{k} из {n} записок', { k: have, n: all })}
          </span>
          <span className={styles['short']}>
            {have}/{all}
          </span>
        </>
      )}
    </small>
  )
}

/** У кого записки главы ещё лежат и сколько их. */
function waiting({ all, have }: DraftChapter): [who: string, count: number][] {
  const left = new Map<string, number>()
  for (const { giver } of all.filter((note) => !have.includes(note)))
    left.set(giver, (left.get(giver) ?? 0) + 1)
  return [...left]
}
