import type { Style } from './types.ts'

export type StyleId = 'mika' | 'goro' | 'toma' | 'fumi' | 'nao'

export const STYLES: Record<StyleId, Style> = {
  mika: { visits: 60, atari: 4, cut: 1, solid: 0, slack: 0.5 },
  goro: { visits: 420, atari: 0, cut: 0, solid: 2, slack: 0.12 },
  toma: { visits: 700, atari: 1, cut: 4, solid: -1, slack: 0.1 },
  fumi: { visits: 2200, atari: 0.5, cut: 1, solid: 0.5, slack: 0 },
  nao: { visits: 420, atari: 0.6, cut: 0.8, solid: 0.5, slack: 0.1 },
}

/** Подсказки и разбор считает не соперник: предел только по времени. Меньше секунды на ход давать нельзя. */
export const DEEP: Style = { ...STYLES.fumi, visits: 40000, slack: 0 }
