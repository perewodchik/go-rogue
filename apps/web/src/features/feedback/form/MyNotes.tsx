import type { FeedbackItem } from '@tropa/protocol'
import { useI18n } from '@tropa/i18n'
import { Button, cx, Icon } from '@tropa/ui'
import { useEffect, useState } from 'react'
import { isOnline } from '../../../model/index.ts'
import { request } from '../../../platform/index.ts'
import { isBoxWeak, sentShots, waitingNotes } from '../core/box.ts'
import { saveNotes } from '../core/save-file.ts'
import type { Note } from '../core/types.ts'
import { change } from '../core/window.ts'
import styles from './MyNotes.module.css'

interface Row {
  key: string
  no: number
  text: string
  page: string
  at: number
  /** Картинка целиком. */
  shot?: string | null
  state: 'waiting' | 'open' | 'done'
  reply?: string
}
interface Loaded {
  here: Note[]
  /** Что уже на сервере. null: ещё не ответил. */
  sent: FeedbackItem[] | null
  shots: Map<number, string>
  isOffline?: boolean
}

function useNotes(): Loaded | null {
  const [notes, setNotes] = useState<Loaded | null>(null)
  useEffect(() => {
    let isGone = false
    const show = (part: Partial<Loaded>) =>
      !isGone && setNotes((before) => ({ here: [], shots: new Map(), sent: null, ...before, ...part }))
    const load = async () => {
      const [here, shots] = await Promise.all([waitingNotes(), sentShots()])
      show({ here: [...here].reverse(), shots, sent: isOnline() ? null : [] })
      if (!isOnline()) return
      try {
        const { items } = await request('GET /api/feedback')
        show({ sent: items.sort((a, b) => b.no - a.no) })
      } catch {
        show({ sent: [], isOffline: true })
      }
    }
    void load()
    return () => {
      isGone = true
    }
  }, [])
  return notes
}
const rowsOf = ({ here, sent, shots }: Loaded): Row[] => [
  ...here.map((note): Row => ({ ...note, key: `here ${note.no}`, state: isOnline() ? 'waiting' : 'open' })),
  ...(sent ?? []).map(({ done, shot, ...note }): Row => ({
    ...note,
    key: `sent ${note.no}`,
    state: done ? 'done' : 'open',
    shot: shot ? shots.get(note.no) : null,
  })),
]

export function MyNotes({ sectionName }: { sectionName(id: string): string | undefined }) {
  const { t } = useI18n()
  const notes = useNotes()
  if (!notes) return <div />
  const rows = rowsOf(notes)
  return (
    <>
      <div className={styles['notes']}>
        {rows.length > 0 && (
          <ol>
            {rows.map((row) => (
              <NoteRow key={row.key} row={row} place={placeOf(row.page, sectionName)} />
            ))}
          </ol>
        )}
        {!rows.length && notes.sent && <p className={styles['none']}>{t('Замечаний пока нет.')}</p>}
      </div>
      <Waiting notes={notes} />
    </>
  )
}

/** Раздел словами, а за столом ещё название занятия. */
function placeOf(page: string, sectionName: (id: string) => string | undefined): string {
  const [path = '', more] = page.split(' · ')
  // Прежние замечания записаны с «#».
  return [sectionName(path.replace(/^[#/]/, '')), more].filter(Boolean).join(': ')
}

function NoteRow({ row, place }: { row: Row; place: string }) {
  const { t, date } = useI18n()
  const { no, text, at, shot, state, reply } = row
  const states = { done: t('сделано'), waiting: t('не отправлено'), open: t('ждёт') }
  return (
    <li>
      {shot ? (
        <button
          type="button"
          className={styles['thumb']}
          aria-label={t('Снимок к замечанию {no}', { no })}
          onClick={() => change({ enlarged: { url: shot } })}
        >
          <img src={shot} alt="" loading="lazy" />
        </button>
      ) : (
        <i className={styles['thumb']}>
          <Icon name="note" />
        </i>
      )}
      <div>
        <p className={styles['head']}>
          {state !== 'waiting' && <b>{`№${no}`}</b>}
          <span className={cx(state === 'done' && styles['done'])}>{states[state]}</span>
          <time>{at ? date(at) : ''}</time>
        </p>
        <p>{text || t('Снимок без текста')}</p>
        {reply && <p className={styles['reply']}>{reply}</p>}
        <small>{place}</small>
      </div>
    </li>
  )
}

/** Почему что-то ещё не ушло и как это забрать. */
function Waiting({ notes: { here, isOffline } }: { notes: Loaded }) {
  const { t } = useI18n()
  const reason = () => {
    if (isOffline) return t('Сервер не отвечает. Показаны только неотправленные.')
    if (!here.length) return ''
    if (isBoxWeak())
      return t('Браузер не даёт хранить данные: замечания пропадут, когда вы закроете страницу. Скачайте их.')
    return isOnline()
      ? t('Неотправленные уйдут сами, когда сервер их примет.')
      : t('Замечания лежат в этом браузере. Скачайте файл и передайте разработчику.')
  }
  const why = reason()
  if (!why) return null
  return (
    <div className={styles['save']}>
      <p>{why}</p>
      {here.length > 0 && (
        <Button icon="save" onClick={() => void saveNotes()}>
          {t('Скачать все')}
        </Button>
      )}
    </div>
  )
}
