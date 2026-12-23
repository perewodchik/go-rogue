// Шаги района с готовыми подписями: из них раскладка строит дорогу.
import { type District, people, program, type TrailStep } from '@tropa/content'
import type { Translator } from '@tropa/i18n'
import { type Saved, stepTitle } from '../../model/index.ts'
import type { Stop } from './layout/types.ts'

/** Подпись под названием: имя соперника, у босса счёт побед. */
export function subtitleOf(state: Saved, step: TrailStep, { t }: Translator): string {
  if (step.kind !== 'duel') return ''
  if (!step.boss) return t(people[step.rival].name)
  const record = state.beat[step.id]
  return record ? t('Босс, побед {a} из 2', { a: Math.min(record.w, 2) }) : t('Босс, до двух побед')
}

export function stopsOf(state: Saved, district: District, translator: Translator): Stop[] {
  const { t } = translator
  const sections = program.find(({ number }) => number === district.stage)!.sections
  return district.steps.map((step) => {
    const sign = step.kind === 'lesson' && sections.find(({ lessons }) => lessons[0]?.id === step.id)
    const branch = district.branches.find(({ at }) => at === step.id)
    return {
      id: step.id,
      kind: step.kind,
      boss: step.kind === 'duel' && !!step.boss,
      title: t(stepTitle(step)),
      small: subtitleOf(state, step, translator),
      ...(sign && { sign: t(sign.title) }),
      ...(branch && { branch: { ...branch, name: t(branch.title) } }),
    }
  })
}
