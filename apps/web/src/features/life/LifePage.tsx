// Сборник «Жизнь и смерть»: каждая сотня книги одной таблицей.
import { useI18n } from '@tropa/i18n'
import { Banner, Icon, Page } from '@tropa/ui'
import { Hundred } from './Hundred.tsx'
import styles from './LifePage.module.css'
import { toDrills } from './links.ts'
import { sets } from './sets.ts'

export function LifePage() {
  const { t } = useI18n()
  return (
    <Page className={styles['life']}>
      <a className={styles['back']} {...toDrills()}>
        <Icon name="stepBack" />
        {t('Практика')}
      </a>
      <Banner className={styles['top']}>
        <div>
          <h1>{t('Жизнь и смерть')}</h1>
          <p>
            {t(
              'Группа живёт, если может построить два глаза. Если не может, её рано или поздно снимут с доски. Здесь первые две сотни задач из «Энциклопедии жизни и смерти» Чо Чикуна: спасайте чёрных и убивайте белых.',
            )}
          </p>
        </div>
      </Banner>
      {sets.map((set) => (
        <Hundred key={set[0]!.n} set={set} />
      ))}
      <p className={styles['source']}>
        {t(
          'Позиции: Чо Чикун, «Энциклопедия жизни и смерти», часть 1. Ответы посчитаны перебором и сверены с разборами на OGS.',
        )}
      </p>
    </Page>
  )
}
