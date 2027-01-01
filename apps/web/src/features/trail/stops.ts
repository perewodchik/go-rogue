// Шаги района с готовыми подписями: из них раскладка строит дорогу.
import { type District, newArticleOf, people, program, termOf, type TrailStep } from '@tropa/content'
import type { Translator } from '@tropa/i18n'
import { EXAM, notesAt, type Saved, stepStatus, stepTitle } from '../../model/index.ts'
import type { Stop } from './layout/types.ts'
import { tasksText } from './texts.ts'

/** Английский термин рядом с русским названием. На других языках слова и так из игры. */
export const termFor = (lesson: string, { lang }: Translator): string | undefined =>
  lang === 'ru' ? termOf(lesson) : undefined

/** Подпись под названием: термин урока, имя соперника, у босса счёт побед, у камня с задачами их число. */
export function subtitleOf(state: Saved, step: TrailStep, translator: Translator): string {
  const { t } = translator
  if (step.kind === 'tasks' && step.exam)
    return t('{a} задач и {b} вопроса', { a: EXAM.tasks, b: EXAM.theory })
  if (step.kind === 'tasks') return tasksText(step.tasks.length, translator)
  if (step.kind === 'lesson') return termFor(step.id, translator) ?? ''
  if (step.kind !== 'duel') return ''
  if (!step.boss) return t(people[step.rival].name)
  const record = state.beat[step.id]
  return record ? t('Босс, побед {a} из 2', { a: Math.min(record.w, 2) }) : t('Босс, до двух побед')
}

/** Сколько записок собрано у соперника. У того, до кого не дошли, об этом не пишем. */
function notesHere(state: Saved, step: TrailStep, { t }: Translator): Stop['notes'] {
  if (step.kind !== 'duel' || stepStatus(state, step.id) === 'lock') return undefined
  const { all, have } = notesAt(state, step.id)
  if (!all.length) return undefined
  const text = t('{a} из {n} записки|{a} из {n} записок|{a} из {n} записок', {
    a: have.length,
    n: all.length,
  })
  return { have: have.length, all: all.length, text }
}

export function stopsOf(state: Saved, district: District, translator: Translator): Stop[] {
  const { t } = translator
  const { sections } = program.find(({ number }) => number === district.stage)!
  // Табличка раздела стоит у того его урока, который на дороге встретится первым.
  const first = new Map(
    sections.map(({ lessons, title }) => [
      district.steps.find(({ id }) => lessons.some((lesson) => lesson.id === id))?.id,
      title,
    ]),
  )
  return district.steps.map((step) => {
    const sign = first.get(step.id)
    const branch = district.branches.find(({ at }) => at === step.id)
    const notes = notesHere(state, step, translator)
    const page = step.kind === 'lesson' && newArticleOf(step.id)
    return {
      id: step.id,
      kind: step.kind,
      boss: step.kind === 'duel' && !!step.boss,
      title: t(stepTitle(step)),
      small: subtitleOf(state, step, translator),
      ...(notes && { notes }),
      ...(page && { page }),
      ...(sign && { sign: t(sign) }),
      ...(branch && { branch: { ...branch, name: t(branch.title) } }),
    }
  })
}
