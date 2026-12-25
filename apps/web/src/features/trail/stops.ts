// Шаги района с готовыми подписями: из них раскладка строит дорогу.
import { type District, people, program, type TrailStep } from '@tropa/content'
import type { Translator } from '@tropa/i18n'
import { notesOf, type Saved, stepStatus, stepTitle } from '../../model/index.ts'
import type { Stop } from './layout/types.ts'

/** Подпись под названием: имя соперника, у босса счёт побед. */
export function subtitleOf(state: Saved, step: TrailStep, { t }: Translator): string {
  if (step.kind !== 'duel') return ''
  if (!step.boss) return t(people[step.rival].name)
  const record = state.beat[step.id]
  return record ? t('Босс, побед {a} из 2', { a: Math.min(record.w, 2) }) : t('Босс, до двух побед')
}

/** Сколько записок собрано у соперника. У того, до кого не дошли, об этом не пишем. */
function notesAt(state: Saved, step: TrailStep, { t }: Translator): Stop['notes'] {
  if (step.kind !== 'duel' || stepStatus(state, step.id) === 'lock') return undefined
  const { all, have } = notesOf(state, step.rival)
  if (!all.length) return undefined
  const text = t('{a} из {n} записки|{a} из {n} записок|{a} из {n} записок', {
    a: have.length,
    n: all.length,
  })
  return { have: have.length, all: all.length, text }
}

export function stopsOf(state: Saved, district: District, translator: Translator): Stop[] {
  const { t } = translator
  const sections = program.find(({ number }) => number === district.stage)!.sections
  return district.steps.map((step) => {
    const sign = step.kind === 'lesson' && sections.find(({ lessons }) => lessons[0]?.id === step.id)
    const branch = district.branches.find(({ at }) => at === step.id)
    const notes = notesAt(state, step, translator)
    return {
      id: step.id,
      kind: step.kind,
      boss: step.kind === 'duel' && !!step.boss,
      title: t(stepTitle(step)),
      small: subtitleOf(state, step, translator),
      ...(notes && { notes }),
      ...(sign && { sign: t(sign.title) }),
      ...(branch && { branch: { ...branch, name: t(branch.title) } }),
    }
  })
}
