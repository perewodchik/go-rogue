// Что на остановке ветки: задачи, страница справочника или позиция.
// Это видно в карточке и в «Следующем шаге».
import { MiniBoard } from '@tropa/board'
import {
  type Branch,
  type BranchStop,
  findLesson,
  manualIndex,
  positions,
  problems,
  type SetStop,
} from '@tropa/content'
import type { Translator } from '@tropa/i18n'
import type { ReactNode } from 'react'
import { branchStatus, findStep, openGame, type Saved, setTitle, stepTitle } from '../../model/index.ts'
import { openStop } from '../../nav/index.ts'
import type { CardAction } from './StepCard.tsx'
import styles from './StepAbout.module.css'
import { tasksText } from './texts.ts'

interface Context {
  state: Saved
  branch: Branch
  i18n: Translator
}
interface Description {
  body: ReactNode
  /** Нет: остановка ещё закрыта. */
  action: CardAction | null
}
/** Что на остановке и какой кнопкой её открыть. */
export function describe(stop: BranchStop, context: Context): Description {
  if ('problems' in stop) return describeProblems(stop, context)
  if ('set' in stop) return describeSet(stop, context)
  if ('page' in stop) return describePage(stop, context)
  if ('lesson' in stop) return describeLesson(stop, context)
  return describePosition(stop, context)
}
const opensAfter = (title: string, { t }: Translator) => (
  <p className={styles['small']}>{t('Откроется после шага «{t}».', { t: t(title) })}</p>
)
function describeProblems(stop: { problems: string }, { state, branch, i18n }: Context): Description {
  const { t } = i18n
  const { title } = findLesson(stop.problems)!
  const status = branchStatus(state, stop, branch.at)
  const n = problems[stop.problems]!.length
  return {
    body: (
      <>
        <h3>{t(title)}</h3>
        <p className={styles['small']}>
          {t('{n} задача без подсказок|{n} задачи без подсказок|{n} задач без подсказок', { n })}
        </p>
        {status === 'lock' && opensAfter(stepTitle(findStep(branch.at)!), i18n)}
      </>
    ),
    action:
      status === 'lock'
        ? null
        : {
            label: status === 'done' ? t('Решить ещё раз') : t('Решать'),
            run: () => openStop(stop),
          },
  }
}
function describeSet(stop: SetStop, { state, branch, i18n }: Context): Description {
  const { t } = i18n
  const status = branchStatus(state, stop, branch.at)
  return {
    body: (
      <>
        <h3>{t(setTitle(stop, branch))}</h3>
        <p className={styles['small']}>{tasksText(stop.tasks.length, i18n)}</p>
        {!stop.about && <p>{t('Приёмы прошлых уроков, которые пригодятся рядом.')}</p>}
        {status === 'lock' && opensAfter(stepTitle(findStep(branch.at)!), i18n)}
      </>
    ),
    action:
      status === 'lock'
        ? null
        : { label: status === 'done' ? t('Решить ещё раз') : t('Решать'), run: () => openStop(stop) },
  }
}
function describeLesson(stop: { lesson: string }, { state, branch, i18n }: Context): Description {
  const { t } = i18n
  const { title, skill } = findLesson(stop.lesson)!
  const status = branchStatus(state, stop, branch.at)
  return {
    body: (
      <>
        <h3>{t(title)}</h3>
        <p className={styles['small']}>{t(skill)}</p>
        {status === 'lock' && opensAfter(stepTitle(findStep(branch.at)!), i18n)}
      </>
    ),
    action:
      status === 'lock'
        ? null
        : { label: status === 'done' ? t('Повторить') : t('Начать урок'), run: () => openStop(stop) },
  }
}
function describePage(stop: { page: string }, { state, branch, i18n }: Context): Description {
  const { t } = i18n
  const locked = branchStatus(state, stop, branch.at) === 'lock'
  const known = manualIndex[stop.page]
  return {
    body: (
      <>
        <h3>{t(known ? known.title : branch.title)}</h3>
        <p className={styles['small']}>{known ? t(known.lead) : t('Страница справочника')}</p>
        {locked && opensAfter(stepTitle(findStep(branch.at)!), i18n)}
      </>
    ),
    action: locked ? null : { label: t('Открыть справочник'), run: () => openStop(stop) },
  }
}
function describePosition(stop: { position: number }, { state, branch, i18n }: Context): Description {
  const { t } = i18n
  const { title, goal, black, white } = positions[stop.position]!
  const locked = branchStatus(state, stop, branch.at) === 'lock'
  return {
    body: (
      <>
        <div className={styles['row']}>
          <MiniBoard position={{ size: 9, black, white }} />
          <div>
            <h3>{t(title)}</h3>
            <p className={styles['small']}>{t(goal)}</p>
          </div>
        </div>
        {locked && opensAfter(stepTitle(findStep(branch.at)!), i18n)}
      </>
    ),
    action: locked
      ? null
      : {
          label: openGame(state, `pos-${stop.position}`) ? t('Продолжить партию') : t('Доиграть'),
          run: () => openStop(stop),
        },
  }
}
