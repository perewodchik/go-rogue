import type { ExerciseRef } from '@tropa/content'
import { note } from '../../platform/index.ts'
import { changeSaved, getSaved } from '../saved/store.ts'
import type { OpenMix, Saved } from '../saved/types.ts'
import { evidenceOf, metaOf, type NewEvidence, recordEvidence } from './evidence.ts'
import { keyOf } from './exercises.ts'
import { tellLevels } from './tell-levels.ts'

export function record(news: NewEvidence): void {
  if (news.type === 'answer') {
    const { ref, ok, first, hint, mix } = news
    note('answer', { id: keyOf(ref), lesson: ref.lesson, ok, first, hint, mix })
  }
  const before = getSaved()
  changeSaved((state) => recordEvidence(state, news, Date.now()))
  tellLevels(before, getSaved())
}

/** Решён ли вопрос с первого раза. */
export const isSolved = (state: Saved, topic: string, ref: ExerciseRef): boolean =>
  !!evidenceOf(state, topic).ok?.[keyOf(ref)]

/** Смесь, которую не дорешали. */
export function openMix(state: Saved = getSaved()): OpenMix | null {
  const { mix } = metaOf(state)
  return mix?.items?.length ? mix : null
}
export const saveMix = (mix: OpenMix | null): void =>
  changeSaved((state) => ({ skill: { ...state.skill, $: { ...metaOf(state), mix } } }))
