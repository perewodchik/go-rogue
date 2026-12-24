import { useI18n } from '@tropa/i18n'
import { cx, Icon } from '@tropa/ui'
import { open } from '../../../nav/index.ts'
import type { Task } from './practice.ts'
import styles from './ManualPage.module.css'

export function PracticeList({ tasks, className }: { tasks: Task[]; className?: string }) {
  const { t } = useI18n()
  if (!tasks.length) return <p>{t('Задач по этой теме пока нет.')}</p>
  return (
    <ul className={cx(styles['practice'], className)}>
      {tasks.map((task) => (
        <li key={task.name}>
          <TaskRow task={task} />
        </li>
      ))}
    </ul>
  )
}

function TaskRow({ task: { icon, name, about, activity } }: { task: Task }) {
  const content = (
    <>
      <i>
        <Icon name={activity ? icon : 'lock'} />
      </i>
      <span>
        <b>{name}</b>
        <small>{about}</small>
      </span>
    </>
  )
  if (!activity) return <div>{content}</div>
  return (
    <button type="button" onClick={() => open(activity)}>
      {content}
      <Icon name="stepForward" />
    </button>
  )
}
