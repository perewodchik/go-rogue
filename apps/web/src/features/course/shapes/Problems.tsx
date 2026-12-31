// Последний шаг занятия: задачи сборника «Жизнь и смерть», где стоит та же форма.
import { useEffect } from 'react'
import { useI18n } from '@tropa/i18n'
import { cx, Icon } from '@tropa/ui'
import { useSaved } from '../../../model/index.ts'
import { open } from '../../../nav/index.ts'
import { Foot } from '../corners/Foot.tsx'
import type { ShapeLesson } from './lesson.ts'
import { isReady, leaveFrom, PROBLEMS, type ProblemGroup } from './problems.ts'
import { ShapeBoard } from './StatusAsk.tsx'
import styles from './Problems.module.css'
import row from '../corners/corners.module.css'

export function Problems({ lesson: { id, forms }, onNext }: { lesson: ShapeLesson; onNext(): void }) {
  const { t } = useI18n()
  const groups = PROBLEMS[id]!
  const isAllReady = groups.every(({ numbers }) => numbers.every(isReady))
  // Вернулись, и отметка больше не нужна: в следующий раз занятие откроется с начала.
  useEffect(() => leaveFrom(null), [])
  return (
    <div className={cx(row['row'], styles['problems'])}>
      <ShapeBoard look={{ position: forms[0]!.position }} label={t(forms[0]!.title)} isShown={false} />
      <div className={row['side']}>
        <div className={row['content']}>
          {groups.map((group) => (
            <Group key={group.title} {...group} lesson={id} />
          ))}
          {!isAllReady && (
            <p className={row['hint']}>{t('Бледные номера есть в книге, но в сборнике их пока нет.')}</p>
          )}
        </div>
      </div>
      <Foot onNext={onNext} />
    </div>
  )
}

function Group({ title, numbers, lesson }: ProblemGroup & { lesson: string }) {
  const { t } = useI18n()
  const { read } = useSaved()
  const solve = (problem: number) => {
    leaveFrom(lesson)
    open({ kind: 'life', book: 'cho', problem })
  }
  return (
    <section>
      <h3>{t(title)}</h3>
      <ul className={styles['numbers']}>
        {numbers.map((n) => {
          const isSolved = !!read[`life/${n}`]
          return (
            <li key={n}>
              <button
                className={cx(isSolved && styles['solved'])}
                disabled={!isReady(n)}
                aria-label={`${t('Задача {n}', { n })}${isSolved ? `, ${t('решена')}` : ''}`}
                onClick={() => solve(n)}
              >
                {n}
                {isSolved && <Icon name="tick" />}
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
