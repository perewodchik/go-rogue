import { useI18n } from '@tropa/i18n'
import { Banner, Button } from '@tropa/ui'
import type { Advice } from '../../model/index.ts'
import { startAdvice } from './start-advice.ts'
import styles from './NextTopic.module.css'

/** «Сейчас полезнее всего»: одна тема, причина и кнопка. */
export function NextTopic({ advice }: { advice: Advice }) {
  const { t, phrase } = useI18n()
  const { topic, label, why, action } = advice
  return (
    <Banner className={styles['now']}>
      <div>
        <p className={styles['lead']}>{t('Сейчас полезнее всего')}</p>
        <h2>{t(topic?.title ?? label)}</h2>
        <p>{phrase(why)}</p>
      </div>
      <Button variant="primary" onClick={() => startAdvice(action)}>
        {t(label)}
      </Button>
    </Banner>
  )
}
