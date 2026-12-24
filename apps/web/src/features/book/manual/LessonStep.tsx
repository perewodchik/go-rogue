import { useI18n } from '@tropa/i18n'
import { cx, Icon } from '@tropa/ui'
import type { ReactNode, Ref } from 'react'
import type { LessonItem } from './lesson-items.ts'
import styles from './LessonPage.module.css'
import type { Task } from './practice.ts'
import { PracticeList } from './PracticeList.tsx'

interface LessonStepProps {
  ref?: Ref<HTMLLIElement> | undefined
  item: LessonItem
  tasks: Task[]
  state: 'open' | 'past' | undefined
  onPick(): void
}
/** Строка шага. Шаг без рисунка показывает сразу весь текст: складывать нечего. */
export function LessonStep({ ref, item, tasks, state, onPick }: LessonStepProps) {
  const { t } = useI18n()
  const title = useTitle(item)
  const look = cx(
    styles['step'],
    item.kind === 'mistake' && styles['mistake'],
    !title && styles['bare'],
    state && styles[state],
  )
  return (
    <li ref={ref} className={look}>
      <button type="button" aria-expanded={state === 'open'} onClick={onPick}>
        <i>{iconOf(item)}</i>
        <b>{title || t(item.text)}</b>
        {item.kind === 'practice' && <PracticeCount tasks={tasks} />}
      </button>
      {title && (
        <div className={styles['words']}>
          <div>
            {item.kind === 'mistake' && item.own && <p className={styles['caption']}>{t(item.own.text)}</p>}
            {item.kind === 'practice' ? <PracticeList tasks={tasks} /> : <p>{t(item.text)}</p>}
          </div>
        </div>
      )}
    </li>
  )
}

function useTitle(item: LessonItem): string {
  const { t } = useI18n()
  if (item.kind === 'mistake') return t('Частая ошибка')
  if (item.kind === 'practice') return t('Попробовать')
  return item.own ? t(item.own.text) : ''
}
function iconOf(item: LessonItem): ReactNode {
  if (item.kind === 'step') return item.number
  return item.kind === 'mistake' ? '!' : <Icon name="problem" />
}

function PracticeCount({ tasks }: { tasks: Task[] }) {
  const { t } = useI18n()
  const n = tasks.filter(({ activity }) => activity).length
  if (n) return <em>{t('{n} задание|{n} задания|{n} заданий', { n })}</em>
  return <em>{tasks.length ? t('пока закрыто') : t('пока нет')}</em>
}
