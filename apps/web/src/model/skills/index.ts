import type { Message } from '@tropa/i18n'

export { chooseMix, chooseTasks } from './choose.ts'
export { evidenceOf, type NewEvidence } from './evidence.ts'
export { type Advice, type AdviceAction, nextAdvice, openPositions } from './next.ts'
export { nextOfTopic, topicSoon } from './opening.ts'
export { rankOf } from './rank.ts'
export { exerciseOf } from './exercise-of.ts'
export { isSolved, openMix, record, saveMix } from './record.ts'
export { allSkills, type Fact, type Skill, skillOf } from './skill-of.ts'
export { watchGames } from './watch.ts'

/** Ступени по порядку. */
export const rungNames: Message[] = [{ t: 'Знаю' }, { t: 'Читаю' }, { t: 'Узнаю сам' }, { t: 'Применяю' }]
