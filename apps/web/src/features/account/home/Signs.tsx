import { people, type PersonId, route } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { Card, cx, Portrait } from '@tropa/ui'
import { faceOf, isDone, type Saved, useSaved } from '../../../model/index.ts'
import styles from './Signs.module.css'

/** Подпись Сидзуки последняя, её здесь не ждут. */
const bosses = (Object.keys(people) as PersonId[]).filter((id) => people[id].boss && id !== 'shizuka')
const isSigned = (state: Saved, id: PersonId) =>
  route.some((step) => step.kind === 'duel' && step.rival === id && step.boss && isDone(state, step.id))

/** Подписи соперников, которые открывают дорогу дальше. */
export function Signs({ className }: { className?: string }) {
  const { t } = useI18n()
  const state = useSaved()
  const signed = bosses.filter((id) => isSigned(state, id))
  return (
    <Card className={cx(styles['signs'], className)}>
      <h2>{t('Подписи')}</h2>
      <p>
        {signed.length === bosses.length
          ? t('Все пять собраны. Сидзука ждёт вас за первой доской.')
          : t('Соберите все пять, и Сидзука пустит вас за первую доску.')}
      </p>
      <ol>
        {bosses.map((id) => {
          const isOn = signed.includes(id)
          return (
            <li key={id} className={cx(isOn && styles['on'])}>
              <Portrait {...faceOf(id)} className={styles['face']} />
              <b>{t(people[id].name)}</b>
              <small>{isOn ? t('Есть') : t('Впереди')}</small>
            </li>
          )
        })}
      </ol>
    </Card>
  )
}
