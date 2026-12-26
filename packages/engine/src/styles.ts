import type { Style } from './types.ts'

export type StyleId =
  | 'mika'
  | 'goro'
  | 'toma'
  | 'fumi'
  | 'ryoko'
  | 'enso'
  | 'zheng'
  | 'soyun'
  | 'kei'
  | 'aoi'
  | 'viktor'
  | 'shizuka'
  | 'lin'
  | 'leon'
  | 'arata'
  | 'nao'

/**
 * Перебор узкий: при том же числе вариантов это сильнее на 140 очков Эло, чем 0.28.
 * Числа вариантов подобраны турниром `npm run strength`, итог в docs/architecture/06-strength.md.
 */
const explore = 0.05

export const STYLES: Record<StyleId, Style> = {
  mika: { visits: 45, atari: 4, cut: 1, solid: 0, slack: 0.5, explore },
  goro: { visits: 260, atari: 0, cut: 0, solid: 2, slack: 0.12, explore },
  toma: { visits: 560, atari: 1, cut: 4, solid: -1, slack: 0.1, explore },
  fumi: { visits: 1500, atari: 0.5, cut: 1, solid: 0.5, slack: 0, explore },
  ryoko: { visits: 500, atari: 0.5, cut: 0.5, solid: 1.5, slack: 0, explore, wise: true },
  enso: { visits: 850, atari: 2, cut: 1, solid: 1, slack: 0, explore, wise: true },
  zheng: { visits: 1250, atari: 1.5, cut: 3, solid: -0.5, slack: 0, explore, wise: true, height: 3 },
  soyun: { visits: 2400, atari: 2, cut: 2, solid: 0, slack: 0, explore, wise: true },
  kei: { visits: 4500, atari: 0.5, cut: 1, solid: 0.5, slack: 0, explore, wise: true, height: -2 },
  aoi: { visits: 8500, atari: 0.5, cut: 1, solid: 0.5, slack: 0, explore, wise: true, height: 2 },
  viktor: { visits: 16000, atari: 0.5, cut: 1, solid: 0.5, slack: 0, explore, wise: true },
  shizuka: { visits: 30000, atari: 1, cut: 1.5, solid: 0.5, slack: 0, explore, wise: true },
  // Силу трёх мастеров верхнего зала ещё не мерили: числа вариантов взяты на глаз.
  lin: { visits: 33000, atari: 0.5, cut: 1, solid: 0.5, slack: 0, explore, wise: true, height: 1 },
  leon: { visits: 35000, atari: 0.5, cut: 0.5, solid: 1.5, slack: 0, explore, wise: true, height: -1 },
  arata: { visits: 38000, atari: 1, cut: 1.5, solid: 0.5, slack: 0, explore, wise: true },
  nao: { visits: 260, atari: 0.6, cut: 0.8, solid: 0.5, slack: 0.1, explore },
}

/** Подсказки и разбор считает не соперник: предел только по времени. Меньше секунды на ход давать нельзя. */
export const DEEP: Style = { ...STYLES.fumi, visits: 40000, slack: 0 }
