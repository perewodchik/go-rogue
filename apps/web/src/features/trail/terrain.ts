// Чем районы отличаются на местности: где на рисунке кончается дорога и что она пересекает.
import type { DistrictId } from '@tropa/content'

/** Дорога на рисунке там, где он кончается: отсюда начинается наша. Доли ширины рисунка. */
export interface Mouth {
  left: number
  right: number
  /** Насколько края расходятся на каждый пиксель вниз. */
  lean: readonly [left: number, right: number]
  /** Цвет дороги на рисунке: он немного другой, чем в теме. */
  tint: string
  /** Настил на рисунке: наша дорога продолжает его доски. */
  planks?: string
  /** Снежный бортик вдоль дороги: ширина слева и справа, доли ширины рисунка. */
  rim?: { left: number; right: number; color: string }
}
export interface Terrain {
  /** Цвет земли у нижнего края рисунка: наша земля начинается с него. */
  soil: string
  /** До какой доли высоты виден рисунок района. */
  cut: number
  /** Чем прикрыт нижний край рисунка: волной у воды, кочками у травы. Иначе он виден по линейке. */
  shore?: 'wave' | 'tufts'
  mouth: Mouth
  /** Сколько неба под названием, доля высоты. */
  clear: number
  /** Холмистость: 1 холмы, 0 ровно. */
  wave: number
  /** Вместо гребней холмов тротуары. */
  kerb?: boolean
  /** После какого шага дорогу пересекает вода. */
  river?: { after: string; kind: 'stream' | 'canal' }
}
/** Рисунок кончается там, где дорога на нём ещё узкая: ниже она расходится, а наша нет. */
export const terrains: Record<DistrictId, Terrain> = {
  tea: {
    soil: '#D1E3B8',
    cut: 0.86,
    mouth: { left: 0.4808, right: 0.6031, lean: [-0.45, 0.54], tint: '#FAF3DA' },
    clear: 0.3,
    wave: 1,
    river: { after: '0.09', kind: 'stream' },
  },
  market: {
    soil: '#FCD97F',
    cut: 0.79,
    clear: 0.09,
    wave: 0.16,
    kerb: true,
    mouth: { left: 0.4022, right: 0.5971, lean: [-0.78, 0.78], tint: '#FEF3D7' },
    river: { after: '1.12', kind: 'canal' },
  },
  temple: {
    soil: '#95CBA7',
    cut: 0.757,
    shore: 'tufts',
    clear: 0.2,
    wave: 0.8,
    mouth: { left: 0.492, right: 0.6062, lean: [-0.5, 0.5], tint: '#E4F0DA' },
  },
  port: {
    soil: '#A1D0E0',
    cut: 0.754,
    clear: 0.2,
    wave: 0.4,
    shore: 'wave',
    mouth: { left: 0.3985, right: 0.6008, lean: [-0.58, 0.58], tint: '#F5E5CD', planks: '#D4C1AE' },
  },
  school: {
    soil: '#D9D8ED',
    cut: 0.85,
    clear: 0.2,
    wave: 1,
    mouth: {
      left: 0.4844,
      right: 0.596,
      lean: [-0.25, 0.75],
      tint: '#F6F3FB',
      rim: { left: 0.004, right: 0.009, color: '#BAB9E0' },
    },
  },
  salon: {
    soil: '#2C2C62',
    cut: 0.75,
    clear: 0.12,
    wave: 0.2,
    mouth: { left: 0.4598, right: 0.5394, lean: [-0.54, 0.54], tint: '#7A6295' },
  },
  hall: {
    soil: '#314868',
    cut: 0.862,
    clear: 0.1,
    wave: 0.2,
    mouth: { left: 0.4025, right: 0.5968, lean: [-0.54, 0.54], tint: '#9E8082' },
  },
}
