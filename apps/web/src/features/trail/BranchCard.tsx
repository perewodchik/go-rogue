// Карточка остановки на ветке: записки, задачи, страница учебника или позиция.
import { MiniBoard } from '@tropa/board'
import { type BranchStop, findLesson, manualIndex, type PersonId, positions, problems } from '@tropa/content'
import { type Translator, useI18n } from '@tropa/i18n'
import type { ReactNode } from 'react'
import { branchStatus, findStep, notesOf, openGame, type Saved, stepTitle } from '../../model/index.ts'
import { open } from '../../nav/index.ts'
import { noteLinks, openPage } from './book-links.ts'
import type { Frame } from './layout/frame.ts'
import type { PlacedBranch } from './layout/types.ts'
import { type CardAction, StepCard } from './StepCard.tsx'
import styles from './StepAbout.module.css'

export function BranchCard(props: {
  placed: PlacedBranch
  index: number
  r: number
  state: Saved
  frame: Frame
}) {
  const { placed, index, r, state, frame } = props
  const i18n = useI18n()
  const { branch } = placed
  const { action, links, body } = describe(branch.stops[index]!, { state, branch, i18n })
  return (
    <StepCard at={{ ...placed.stops[index]!, r }} frame={frame} action={action} links={links}>
      {body}
    </StepCard>
  )
}

interface Context {
  state: Saved
  branch: PlacedBranch['branch']
  i18n: Translator
}
interface Description {
  body: ReactNode
  action?: CardAction | null
  links?: CardAction[]
}
function describe(stop: BranchStop, context: Context): Description {
  if ('notes' in stop) return describeNotes(stop.notes, context)
  if ('problems' in stop) return describeProblems(stop, context)
  if ('page' in stop) return describePage(stop.page, context)
  return describePosition(stop, context)
}
const opensAfter = (title: string, { t }: Translator) => (
  <p className={styles['small']}>{t('Откроется после шага «{t}».', { t: t(title) })}</p>
)
function describeNotes(who: PersonId, { state, branch, i18n }: Context): Description {
  const { t } = i18n
  const { all, have } = notesOf(state, who)
  const count = t('{a} из {n} записки|{a} из {n} записок|{a} из {n} записок', {
    a: have.length,
    n: all.length,
  })
  return {
    body: (
      <>
        <h3>{branch.name}</h3>
        <p className={styles['small']}>
          {count}. {t('Новую дают после каждой партии, даже проигранной.')}
        </p>
      </>
    ),
    links: noteLinks(have, i18n),
  }
}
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
        {status === 'lock' && opensAfter(title, i18n)}
      </>
    ),
    action:
      status === 'lock'
        ? null
        : {
            label: status === 'done' ? t('Решить ещё раз') : t('Решать'),
            run: () => open({ kind: 'problems', lesson: stop.problems }),
          },
  }
}
function describePage(page: string, { branch, i18n: { t } }: Context): Description {
  const known = manualIndex[page]
  return {
    body: (
      <>
        <h3>{known ? t(known.title) : branch.name}</h3>
        <p className={styles['small']}>{known ? t(known.lead) : t('Страница учебника')}</p>
      </>
    ),
    action: { label: t('Открыть учебник'), run: () => openPage(page) },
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
          run: () => open({ kind: 'position', index: stop.position }),
        },
  }
}
