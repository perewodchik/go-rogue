import { useI18n } from '@tropa/i18n'
import { enclosedLand, type Refusal } from '@tropa/go'
import { StoneDot } from '@tropa/ui'
import type { ReactNode } from 'react'
import { useStudyOptions } from './options.ts'
import { isWhole } from './reader.ts'
import type { StudySession } from './session.ts'
import styles from './Verdict.module.css'

/** Одна строка: чей ход и кто впереди. Высота у неё всегда одна, доска не прыгает. */
export function Verdict({ session }: { session: StudySession }) {
  return (
    <div className={styles['verdict']}>
      <div className={styles['line']}>
        <p role="status">
          <Said session={session} />
        </p>
        <Taken session={session} />
      </div>
      <Chance session={session} />
    </div>
  )
}

function Said({ session }: { session: StudySession }): ReactNode {
  const { t } = useI18n()
  const { refusal, erased, hasFailed } = session.use()
  const reasons: Partial<Record<Refusal, string>> = {
    ko: t('Это ко: сразу брать обратно нельзя.'),
    suicide: t('Сюда нельзя: у камня не будет дыханий.'),
    taken: t('Здесь уже стоит камень.'),
  }
  if (refusal) return reasons[refusal]
  const offer = (said: string, label: string, onPress: () => void) => (
    <>
      {said}{' '}
      <button type="button" className={styles['again']} onClick={onPress}>
        {label}
      </button>
    </>
  )
  if (erased) return offer(t('Ветка стёрта.'), t('Вернуть ветку'), session.bringBack)
  if (hasFailed) return offer(t('Не получилось посчитать.'), t('Посчитать ещё раз'), session.think)
  return (
    <>
      <StoneDot color={session.color} className={styles['dot']} />{' '}
      {session.color === 'B' ? t('Ход чёрных') : t('Ход белых')}
      <Score session={session} />
    </>
  )
}

/** Счёт компьютера, а где его помощь закрыта, окружённое пунктами. */
function Score({ session }: { session: StudySession }) {
  const { t, num } = useI18n()
  const { study, at, reading, isReading } = session.use()
  const { land, best } = useStudyOptions()
  const score = (text: string) => <span className={styles['score']}>{text}</span>
  if (study.help === 'own') {
    if (!land) return null
    const { B, W } = enclosedLand(session.boardAt(at))
    return score(t('Окружено: чёрные {b}, белые {w}', { b: num(B.length), w: num(W.length) }))
  }
  if (!(land || (best && study.help === 'full')) || !isWhole(study.view)) return null
  if (!reading) return isReading ? score(t('Считаю…')) : null
  const lead = Math.round(reading.value.lead * 2) / 2
  if (!lead) return score(t('Почти поровну'))
  const values = { k: num(Math.abs(lead)) }
  return score(lead > 0 ? t('Чёрные впереди на ≈{k}', values) : t('Белые впереди на ≈{k}', values))
}

/** Сколько камней снял каждый. */
function Taken({ session }: { session: StudySession }) {
  const { t, num } = useI18n()
  const { at, refusal } = session.use()
  const board = session.boardAt(at)
  const [b, w] = [board.capturedBy('B'), board.capturedBy('W')]
  if (refusal || !(b || w)) return null
  const label = t('Снято: чёрные {b}, белые {w}', { b: num(b), w: num(w) })
  return (
    <small title={label} aria-label={label} role="img">
      {t('Снято')} <StoneDot color="B" className={styles['dot']} /> {num(b)}{' '}
      <StoneDot color="W" className={styles['dot']} /> {num(w)}
    </small>
  )
}

/** Полоска: доля чёрных это их шанс. У рисунка без коми его нет. */
function Chance({ session }: { session: StudySession }) {
  const { t } = useI18n()
  const { study, reading } = session.use()
  if (!reading || study.komi === null || !isWhole(study.view)) return null
  const share = Math.round(reading.value.win * 100)
  const label = t('Шанс чёрных {k}%', { k: share })
  return (
    <div className={styles['chance']} role="img" aria-label={label} title={label}>
      <i style={{ width: `${share}%` }} />
    </div>
  )
}
