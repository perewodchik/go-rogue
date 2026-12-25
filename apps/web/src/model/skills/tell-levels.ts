import { topics } from '@tropa/content'
import { note } from '../../platform/index.ts'
import type { Saved } from '../saved/types.ts'
import { evidenceOf } from './evidence.ts'

/** Записывает, какие навыки поднялись на ступень. */
export function tellLevels(before: Saved, after: Saved): void {
  for (const { id } of topics) {
    const [from = 0, to = 0] = [evidenceOf(before, id).top, evidenceOf(after, id).top]
    if (to > from) note('level', { id, from, to })
  }
}
