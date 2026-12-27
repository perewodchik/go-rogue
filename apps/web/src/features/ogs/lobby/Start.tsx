// Начать самому: заявка для всех или вызов одному. Стоит над списками, потому что это действия, а не люди.
import { useI18n } from '@tropa/i18n'
import { Icon } from '@tropa/ui'
import styles from './Start.module.css'
import type { ListProps } from './target.ts'

export const Start = ({ onChoose }: Pick<ListProps, 'onChoose'>) => {
  const { t } = useI18n()
  return (
    <div className={styles['start']}>
      <button type="button" onClick={() => onChoose({ kind: 'own' })}>
        <Icon name="plus" />
        {t('Создать заявку')}
      </button>
      <button type="button" onClick={() => onChoose({ kind: 'call' })}>
        <Icon name="person" />
        {t('Позвать по нику')}
      </button>
    </div>
  )
}
