import { useI18n } from '@tropa/i18n'
import { cx } from '@tropa/ui'
import { rankText } from '../../../model/index.ts'
import type { Form } from './form.ts'
import styles from './PastGames.module.css'

/** Карточка игрока: сила, последние партии точками, серия и счёт по доскам. */
export function FormCard({ form }: { form: Form }) {
  const { t } = useI18n()
  const { last, won, lost, streak, boards, rank } = form
  const series = last[0]
    ? t('{n} победа подряд|{n} победы подряд|{n} побед подряд', { n: streak })
    : t('{n} поражение подряд|{n} поражения подряд|{n} поражений подряд', { n: streak })
  return (
    <div className={styles['form']}>
      {rank !== undefined && <b className={styles['rank']}>{rankText(rank)}</b>}
      <span>
        <span className={styles['dots']} aria-hidden="true">
          {last.toReversed().map((isWon, i) => (
            <i key={i} className={cx(isWon && styles['win'])} />
          ))}
        </span>
        <small>
          {[
            t('последние {n}: {a} : {b}', { n: last.length, a: won, b: lost }),
            streak > 1 ? series : '',
            ...(boards.length > 1 ? boards.map((one) => `${one.n}×${one.n} ${one.won}:${one.lost}`) : []),
          ]
            .filter(Boolean)
            .join(' · ')}
        </small>
      </span>
    </div>
  )
}
