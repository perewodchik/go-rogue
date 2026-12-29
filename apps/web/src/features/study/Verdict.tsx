import { useI18n } from '@tropa/i18n'
import { enclosedLand } from '@tropa/go'
import { useStudyOptions } from './options.ts'
import { isWhole } from './reader.ts'
import type { StudySession } from './session.ts'
import styles from './Verdict.module.css'

/** Чей ход, кто впереди и сколько камней снято. */
export function Verdict({ session }: { session: StudySession }) {
  const { t, num } = useI18n()
  const { refusal, at } = session.use()
  const board = session.boardAt(at)
  const taken = { B: board.capturedBy('B'), W: board.capturedBy('W') }
  return (
    <div className={styles['verdict']}>
      <p role="status">
        {refusal === 'ko' ? (
          t('Это ко: сразу брать обратно нельзя.')
        ) : refusal === 'suicide' ? (
          t('Сюда нельзя: у камня не будет дыханий.')
        ) : refusal === 'taken' ? (
          t('Здесь уже стоит камень.')
        ) : (
          <ScoreLine session={session} />
        )}
      </p>
      {(taken.B > 0 || taken.W > 0) && (
        <small>{t('Снято: чёрные {b}, белые {w}', { b: num(taken.B), w: num(taken.W) })}</small>
      )}
      <Chance session={session} />
      <HelpNote session={session} />
    </div>
  )
}

/** Счёт компьютера, а где его помощь закрыта, окружённое пунктами. */
function ScoreLine({ session }: { session: StudySession }) {
  const { t, num } = useI18n()
  const { study, at, reading, isReading, hasFailed } = session.use()
  const { land, best } = useStudyOptions()
  const turn = session.color === 'B' ? t('Ход чёрных') : t('Ход белых')
  if (study.help === 'own') {
    if (!land) return turn
    const { B, W } = enclosedLand(session.boardAt(at))
    return t('Окружено: чёрные {b}, белые {w}', { b: num(B.length), w: num(W.length) })
  }
  if (hasFailed)
    return (
      <>
        {t('Не получилось посчитать.')}{' '}
        <button type="button" className={styles['again']} onClick={session.think}>
          {t('Посчитать ещё раз')}
        </button>
      </>
    )
  if (!(land || (best && study.help === 'full')) || !isWhole(study.view)) return turn
  if (!reading) return isReading ? t('Считаю…') : turn
  const lead = Math.round(reading.value.lead * 2) / 2
  if (!lead) return t('Почти поровну')
  const values = { k: num(Math.abs(lead)) }
  return lead > 0 ? t('Чёрные впереди на ≈{k}', values) : t('Белые впереди на ≈{k}', values)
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

/** Почему часть помощи закрыта и когда откроется. */
function HelpNote({ session }: { session: StudySession }) {
  const { t } = useI18n()
  const { help, until } = session.use().study
  if (help === 'full') return null
  const text =
    until === 'answer'
      ? t('Лучшие ходы откроются после вашего ответа.')
      : help === 'own'
        ? t('Партия идёт: ветки ваши, а подсказки компьютера откроются после неё.')
        : t('Лучшие ходы откроются после партии.')
  return <small>{text}</small>
}
