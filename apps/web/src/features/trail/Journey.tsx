import type { District } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import type { Saved } from '../../model/index.ts'
import { DistrictList } from './DistrictList.tsx'
import type { Travel } from './travel.ts'
import styles from './Journey.module.css'

/** «Дорога в столицу»: все районы и чьи подписи уже получены. */
export function Journey({ here, state, onTravel }: { here: District; state: Saved; onTravel: Travel }) {
  const { t } = useI18n()
  return (
    <aside className={styles['journey']}>
      <div>
        <h2>{t('Дорога в столицу')}</h2>
        <DistrictList {...{ here, state, onTravel }} />
      </div>
    </aside>
  )
}
