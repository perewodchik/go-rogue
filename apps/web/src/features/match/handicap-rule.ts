// Авто-фора: три результата подряд меняют её на одну ступень.
import { maxHandicap } from '@tropa/go'
import type { DuelRecord } from '../../model/index.ts'

const IN_A_ROW = 3
const MOST = 5

export interface HandicapRule {
  record: DuelRecord
  /** Фора в следующей партии, если она поменялась. */
  changed: { better: boolean; handicap: number } | null
}

/**
 * Фора 1 это первый ход без коми. На первой улице коми и так 0,5, поэтому там сразу 2.
 * komi: коми без форы.
 */
export function nextHandicap(record: DuelRecord, won: boolean, size: number, komi: number): HandicapRule {
  const hasFirstStep = komi > 0.5
  const most = Math.min(MOST, maxHandicap(size))
  const streak = won ? Math.max(0, record.s || 0) + 1 : Math.min(0, record.s || 0) - 1
  const now = record.h || 0
  const change = (handicap: number): HandicapRule => ({
    record: { ...record, h: handicap, s: 0 },
    changed: { better: won, handicap },
  })
  if (streak <= -IN_A_ROW && now < most) return change(now ? now + 1 : hasFirstStep ? 1 : 2)
  if (streak >= IN_A_ROW && now) return change(now === 2 && !hasFirstStep ? 0 : now - 1)
  return { record: { ...record, s: streak }, changed: null }
}
