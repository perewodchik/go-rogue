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
  zheng: { visits: 1350, atari: 1.5, cut: 3, solid: -0.5, slack: 0, explore, wise: true, height: 3 },
  soyun: { visits: 2300, atari: 2, cut: 2, solid: 0, slack: 0, explore, wise: true },
  kei: { visits: 4000, atari: 0.5, cut: 1, solid: 0.5, slack: 0, explore, wise: true, height: -2 },
  aoi: { visits: 6200, atari: 0.5, cut: 1, solid: 0.5, slack: 0, explore, wise: true, height: 2 },
  viktor: { visits: 9500, atari: 0.5, cut: 1, solid: 0.5, slack: 0, explore, wise: true },
  shizuka: { visits: 1, blur: 0.24, atari: 1, cut: 1.5, solid: 0.5, slack: 0, explore, neural: true },
  lin: { visits: 1, blur: 0.08, atari: 0.5, cut: 1, solid: 0.5, slack: 0, explore, neural: true, height: 1 },
  leon: {
    visits: 4,
    blur: 0,
    atari: 0.5,
    cut: 0.5,
    solid: 1.5,
    slack: 0,
    explore,
    neural: true,
    height: -1,
  },
  arata: { visits: 10, blur: 0, atari: 1, cut: 1.5, solid: 0.5, slack: 0, explore, neural: true },
  nao: { visits: 260, atari: 0.6, cut: 0.8, solid: 0.5, slack: 0.1, explore },
}

/** На 9×9 Чжэн играет, как при первой встрече в порту. К большой доске он готовился и считает дальше. */
const ON_BIG_BOARD: Partial<Record<StyleId, Style>> = { zheng: { ...STYLES.zheng, visits: 2300 } }
/** Как соперник играет на такой доске. */
export const styleOn = (who: StyleId, size: number): Style => (size > 9 && ON_BIG_BOARD[who]) || STYLES[who]

/** Подсказки и разбор считает не соперник: предел только по времени. Меньше секунды на ход давать нельзя. */
export const DEEP: Style = { ...STYLES.fumi, visits: 40000, slack: 0 }
