// Слова вокруг варианта: что стоит за краем картинки и почему вариант кончился.
import { beyond } from '@tropa/board'
import { useI18n } from '@tropa/i18n'
import { framesOf, nameOf } from '../positions.ts'
import { cornerView, type Part } from './line.ts'
import styles from './corners.module.css'

/** Вариант сыгран: почему дальше здесь не играют. */
export function End({ part }: { part: Part }) {
  const { t } = useI18n()
  return (
    <section className={styles['speech']}>
      <h4>{t('Почему на этом всё')}</h4>
      <p>{t(part.end.text)}</p>
    </section>
  )
}

/** Видна четверть доски, а выбор стороны зависит и от камней за её краем. */
export function Around({ part }: { part: Part }) {
  const { t } = useI18n()
  const [start] = framesOf(part.setup)
  const stones = beyond(cornerView(0), start!.black, start!.white)
  if (!stones.length) return null
  const names = stones.map(({ point, stone }) =>
    stone === 'B' ? t('чёрный {p}', { p: nameOf(point) }) : t('белый {p}', { p: nameOf(point) }),
  )
  return (
    <p className={styles['hint']}>
      {t('Стрелки у края: дальше по этим линиям стоят {list}. Вся доска открывается в анализе.', {
        list: names.join(', '),
      })}
    </p>
  )
}
