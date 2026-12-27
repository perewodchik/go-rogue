// Начать самому: заявка для всех или вызов одному. Стоит над списками, потому что это действия, а не люди.
import { Icon } from '@tropa/ui'
import styles from './Start.module.css'
import type { ListProps } from './target.ts'

export const Start = ({ onChoose }: Pick<ListProps, 'onChoose'>) => (
  <div className={styles['start']}>
    <button type="button" onClick={() => onChoose({ kind: 'own' })}>
      <Icon name="plus" />
      Создать заявку
    </button>
    <button type="button" onClick={() => onChoose({ kind: 'call' })}>
      <Icon name="person" />
      Позвать по нику
    </button>
  </div>
)
