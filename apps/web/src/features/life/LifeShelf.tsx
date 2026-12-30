// Карточка сборника на странице «Практика». Вся карточка ведёт к списку, кнопка сразу к следующей задаче.
import { MiniBoard } from '@tropa/board'
import { useI18n } from '@tropa/i18n'
import { Button } from '@tropa/ui'
import { useSaved } from '../../model/index.ts'
import { go, open } from '../../nav/index.ts'
import { diagramOf } from './diagram.ts'
import styles from './LifeShelf.module.css'
import { SetProgress } from './SetProgress.tsx'
import { findLife, nextLife, sets, solvedIn } from './sets.ts'

export function LifeShelf() {
  const { t } = useI18n()
  const state = useSaved()
  const solved = solvedIn(state, sets.flat())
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
          <button onClick={() => go({ screen: 'drills', life: true })}>
            {t('Задачи на жизнь и смерть')}
          </button>
        </h3>
        <p>{t('Две сотни задач из книги Чо Чикуна. Белые отвечают на каждый ваш ход.')}</p>
        <SetProgress />
      </div>
      <Button onClick={begin}>{!next ? t('Открыть список') : solved ? t('Продолжить') : t('Начать')}</Button>
    </section>
  )
}
