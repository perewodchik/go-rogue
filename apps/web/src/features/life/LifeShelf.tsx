// Карточка сборника на странице «Задачи»: сколько решено и кнопка сразу к следующей задаче.
import { MiniBoard } from '@tropa/board'
import { useI18n } from '@tropa/i18n'
import { Button, Meter } from '@tropa/ui'
import { useSaved } from '../../model/index.ts'
import { go, open } from '../../nav/index.ts'
import styles from './LifeShelf.module.css'
import { toLife } from './links.ts'
import { diagramOf } from './solve.tsx'
import { findLife, lifeCount, nextLife, solvedIn, tens } from './tens.ts'

export function LifeShelf() {
  const { t } = useI18n()
  const state = useSaved()
  const solved = solvedIn(state, tens.flat())
  const next = nextLife(state)
  const begin = () => {
    go({ screen: 'drills', life: true })
    if (next) open({ kind: 'life', problem: next.n })
  }
  return (
    <section className={styles['card']}>
      <MiniBoard position={diagramOf(next ?? findLife(1))} size={112} />
      <div className={styles['words']}>
        <h3>
          <a {...toLife()}>{t('Задачи на жизнь и смерть')}</a>
        </h3>
        <p>{t('По десять за раз. Белые отвечают на каждый ваш ход.')}</p>
        <div className={styles['progress']}>
          <Meter done={solved} of={lifeCount} />
          <small>{t('Решено {k} из {n}', { k: solved, n: lifeCount })}</small>
        </div>
      </div>
      <Button onClick={begin}>{!next ? t('Открыть список') : solved ? t('Продолжить') : t('Начать')}</Button>
    </section>
  )
}
