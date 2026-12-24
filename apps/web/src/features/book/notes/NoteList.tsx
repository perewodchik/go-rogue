import { personByName } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { ButtonLink, cx, Icon, Portrait } from '@tropa/ui'
import { artUrl, faceOf, type Saved } from '../../../model/index.ts'
import book from '../Book.module.css'
import { linkTo, toNote } from '../links.ts'
import { chapters, type OpenNotes } from './chapters.ts'
import { giverOf, isFresh, numberOf } from './collected.ts'
import styles from './Notes.module.css'
import { remainingAt } from './remaining.ts'

const LAST_CHAPTER = 6

/** Записки главы: какие есть и у кого остальные. */
export function NoteList({ open, state }: { open: OpenNotes; state: Saved }) {
  const { t } = useI18n()
  const { chapter, reached, all, have, shown } = open
  const about = () => {
    if (chapter > reached)
      return chapter === LAST_CHAPTER
        ? t('Вторая часть салона откроется после экзамена на 4 кю.')
        : t('Глава откроется, когда вы дойдёте до этого района.')
    const count = { k: have.length, n: all.length }
    return t('{k} из {n} записки|{k} из {n} записок|{k} из {n} записок', count)
  }
  return (
    <section className={styles['list']}>
      <h1>{t(chapters[chapter]!.name)}</h1>
      <p className={cx(book['hint'], styles['hint'])}>{about()}</p>
      {have.length > 0 && (
        <ul className={styles['have']}>
          {have.map((note) => (
            <li key={note.title}>
              <a
                className={styles['note']}
                {...toNote(numberOf(note))}
                aria-current={note === shown ? 'page' : undefined}
              >
                <Portrait {...faceOf(giverOf(note))} className={styles['face']} />
                <span>
                  <b>{t(note.title)}</b>
                  <small>{t(note.about)}</small>
                </span>
                {isFresh(state, note) && note !== shown && (
                  <em title={t('Ещё не прочитана')}>
                    <span className={book['hidden']}>{t('Ещё не прочитана')}</span>
                  </em>
                )}
              </a>
            </li>
          ))}
        </ul>
      )}
      <Remaining open={open} />
      <img className={styles['still']} src={artUrl(chapters[chapter]!.still)} alt="" />
    </section>
  )
}

function Remaining({ open: { all, have, chapter, reached } }: { open: OpenNotes }) {
  const i18n = useI18n()
  const { t } = i18n
  const left = new Map<string, number>()
  for (const note of all) if (!have.includes(note)) left.set(note.giver, (left.get(note.giver) ?? 0) + 1)
  if (!left.size)
    return (
      <p className={styles['full']}>
        <Icon name="tick" />
        {t('Глава собрана')}
      </p>
    )
  return (
    <>
      <ul className={styles['rest']}>
        {[...left].map(([who, n]) => (
          <li key={who}>
            <Portrait {...faceOf(personByName(who)!)} className={styles['face']} />
            <span>{remainingAt(who, n, i18n)}</span>
          </li>
        ))}
      </ul>
      {chapter <= reached && (
        <div className={styles['how']}>
          <p>{t('Записку отдают после партии, и после победы, и после поражения.')}</p>
          <ButtonLink className={styles['other']} {...linkTo({ screen: 'play' })}>
            {t('К соперникам')}
          </ButtonLink>
        </div>
      )}
    </>
  )
}
