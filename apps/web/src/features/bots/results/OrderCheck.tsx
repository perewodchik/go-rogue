import { people } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { NoteBox } from '@tropa/ui'
import type { StepCheck, Verdict } from '../core/score.ts'
import styles from './Ladder.module.css'

type Translate = ReturnType<typeof useI18n>['t']
const SIGNS: Record<Verdict, string> = { right: '✓', wrong: '!', none: '·', few: '?', close: '≈' }

/** Вывод о гипотезе: общий и по каждой соседней паре. */
export function OrderCheck({ checks }: { checks: readonly StepCheck[] }) {
  const { t } = useI18n()
  const count = (verdict: Verdict) => checks.filter((check) => check.verdict === verdict).length
  const right = count('right')
  const wrong = count('wrong')
  // Пока пара не играла, сказать о ней нечего.
  const played = checks.filter(({ verdict }) => verdict !== 'none')
  const tone = wrong ? 'bad' : right === checks.length ? 'ok' : 'plain'
  return (
    <>
      <NoteBox tone={tone} role="status" className={styles['verdict']}>
        {summary(right, wrong, checks.length, t)}
      </NoteBox>
      {played.length > 0 && (
        <ul className={styles['checks']} aria-label={t('Соседи по тропе')}>
          {played.map((check) => (
            <li key={check.upper} data-verdict={check.verdict}>
              <i aria-hidden="true">{SIGNS[check.verdict]}</i>
              <span>{checkText(check, t)}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

function summary(right: number, wrong: number, all: number, t: Translate): string {
  if (wrong) return t('Порядок нарушен: соседних пар, где дальний слабее, {k} из {all}.', { k: wrong, all })
  if (right === all) return t('Гипотеза подтвердилась: каждый следующий на тропе сильнее предыдущего.')
  return t('Пока неясно. Порядок подтверждён у соседних пар: {k} из {all}.', { k: right, all })
}

function checkText({ lower, upper, wins, games, verdict }: StepCheck, t: Translate): string {
  const near = t(people[lower].name)
  const far = t(people[upper].name)
  const score = { far, near, w: wins, all: games }
  switch (verdict) {
    case 'right':
      return t('{far} сильнее, чем {near}: {w} из {all}', score)
    case 'wrong':
      return t('Нарушение: {far} слабее, чем {near}, побед {w} из {all}', score)
    case 'few':
      return t('{far} и {near}: пока неясно, мало партий, побед {w} из {all}', score)
    case 'close':
      return t('{far} и {near}: разницы не видно, побед {w} из {all}', score)
    case 'none':
      return t('{far} и {near}: ещё не играли', { far, near })
  }
}
