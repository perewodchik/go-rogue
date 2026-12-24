import { type District, districts, people, type PersonId, route } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { cx, Portrait } from '@tropa/ui'
import type { CSSProperties } from 'react'
import { currentDistrict, districtCount, faceOf, isDone, type Saved, useSaved } from '../../../model/index.ts'
import { go } from '../../../nav/index.ts'
import styles from './TrailLine.module.css'

/** Чья подпись открывает дорогу из района. Последний район салон: Сидзуку дорога не ждёт. */
const bossOf = ({ people: locals, id }: District): PersonId | undefined =>
  id === 'salon' ? undefined : locals.find((who) => people[who].boss)
const isSigned = (state: Saved, who: PersonId) =>
  route.some((step) => step.kind === 'duel' && step.rival === who && step.boss && isDone(state, step.id))

/** Вся тропа одной строкой: шесть районов, между ними соперники, чья подпись открывает дорогу. */
export function TrailLine({ className }: { className?: string }) {
  const { t } = useI18n()
  const state = useSaved()
  const here = currentDistrict(state)
  const { done, all } = districtCount(state, here)
  const bosses = districts.map(bossOf).filter((who) => who !== undefined)
  const signed = bosses.filter((who) => isSigned(state, who))
  return (
    <button type="button" className={cx(styles['line'], className)} onClick={() => go({ screen: 'trail' })}>
      <span className={styles['words']}>
        <b>{t(here.name)}</b>
        <span>{t('Пройдено уроков: {k} из {m}', { k: done, m: all })}</span>
        <span className={styles['signs']}>
          {t('Подписи: {k} из {n}', { k: signed.length, n: bosses.length })}
        </span>
      </span>
      <span className={styles['road']} aria-hidden>
        {districts.map((district) => {
          const boss = bossOf(district)
          const count = districtCount(state, district)
          const style = { '--done': count.done / count.all } as CSSProperties
          return (
            <span key={district.id} className={styles['part']} title={t(district.name)}>
              <i style={style} />
              {boss && (
                <Portrait
                  {...faceOf(boss)}
                  className={cx(styles['face'], signed.includes(boss) && styles['on'])}
                />
              )}
            </span>
          )
        })}
      </span>
    </button>
  )
}
