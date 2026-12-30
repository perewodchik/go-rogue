import { type District, people } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { Icon, Portrait } from '@tropa/ui'
import { useId } from 'react'
import { bossOf, faceOf, type Saved } from '../../../model/index.ts'
import type { RoadLayout } from '../layout/types.ts'
import { isOpen as isRoadOpen, isSigned } from '../texts.ts'
import type { Travel } from '../travel.ts'
import { Arch, archPlace } from './Arch.tsx'
import styles from './Gate.module.css'

interface GateProps {
  here: District
  next: District
  state: Saved
  layout: RoadLayout
  onTravel: Travel
}
/**
 * Ворота в конце дороги, они же кнопка в следующий район. Под указателем занавески поднимаются,
 * а табличка над крышей разворачивается. Подпись босса получена: открыто и развёрнуто сразу.
 */
export function Gate({ here, next, state, layout, onTravel }: GateProps) {
  const { t } = useI18n()
  const about = useId()
  const boss = bossOf(here)
  const isOpen = isRoadOpen(state, here)
  const words = isSigned(state, here)
    ? t('Подпись получена, ворота открыты.')
    : isOpen
      ? t('Ворота открыты. За подписью можно вернуться.')
      : t('Ворота открывает подпись. Её ставит {t}, нужны две победы.', { t: t(people[boss].name) })
  const offer = isOpen ? t('В путь') : t('Заглянуть вперёд')
  return (
    <button
      type="button"
      className={styles['gate']}
      data-gate={isOpen ? 'open' : 'shut'}
      style={archPlace(layout.gate)}
      aria-label={`${offer}: ${t(next.name)}`}
      aria-describedby={about}
      onClick={() => onTravel(next)}
    >
      <Arch here={here} next={next} />
      <span className={styles['sign']} data-sign>
        <small>{t('Дальше по дороге')}</small>
        <b>{t(next.name)}</b>
        <span className={styles['more']}>
          <span>
            <span className={styles['words']}>
              {!isOpen && <Portrait {...faceOf(boss)} className={styles['face']!} />}
              <span id={about}>{words}</span>
            </span>
            <span className={styles['offer']}>
              {offer}
              <Icon name="forward" />
            </span>
          </span>
        </span>
      </span>
    </button>
  )
}
