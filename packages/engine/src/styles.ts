import type { Style } from './types.ts'

export type StyleId = 'mika' | 'goro' | 'toma' | 'fumi' | 'nao'

/**
 * Перебор узкий: при том же числе вариантов это сильнее на 140 очков Эло, чем 0.28 в прототипе.
 * Числа вариантов подобраны турниром `npm run strength`, итог в docs/architecture/06-strength.md.
 */
const explore = 0.05

export const STYLES: Record<StyleId, Style> = {
  mika: { visits: 45, atari: 4, cut: 1, solid: 0, slack: 0.5, explore },
  goro: { visits: 260, atari: 0, cut: 0, solid: 2, slack: 0.12, explore },
  toma: { visits: 560, atari: 1, cut: 4, solid: -1, slack: 0.1, explore },
  fumi: { visits: 1500, atari: 0.5, cut: 1, solid: 0.5, slack: 0, explore },
  nao: { visits: 260, atari: 0.6, cut: 0.8, solid: 0.5, slack: 0.1, explore },
}

/** Подсказки и разбор считает не соперник: предел только по времени. Меньше секунды на ход давать нельзя. */
export const DEEP: Style = { ...STYLES.fumi, visits: 40000, slack: 0 }
