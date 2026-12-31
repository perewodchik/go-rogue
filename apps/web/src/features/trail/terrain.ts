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
/**
 * Дорожка на всех рисунках узкая, почти как наша, и уходит вниз у середины:
 * переход короткий и везде одинаковый.
 * Рисунок кончается под последней вещью на переднем плане.
 */
export const terrains: Record<DistrictId, Terrain> = {
  tea: {
    soil: '#D1E3B8',
    cut: 0.87,
    clear: 0.235,
    wave: 1,
    mouth: { left: 0.484, right: 0.5504, lean: [-0.19, 0.03], tint: '#FCF4D9' },
    river: { after: '0.09', kind: 'stream' },
  },
  market: {
    soil: '#EDD9B6',
    cut: 0.87,
    clear: 0.29,
    wave: 0.16,
    kerb: true,
    mouth: { left: 0.502, right: 0.564, lean: [-0.83, -0.36], tint: '#F7F3E7' },
    river: { after: '1.12', kind: 'canal' },
  },
  temple: {
    soil: '#97CAA4',
    cut: 0.9,
    shore: 'tufts',
    clear: 0.24,
    wave: 0.8,
    mouth: { left: 0.4802, right: 0.5499, lean: [-0.59, -0.45], tint: '#E9EAD6' },
  },
  port: {
    soil: '#B7D8DF',
    cut: 0.785,
    clear: 0.25,
    wave: 0.4,
    shore: 'wave',
    mouth: { left: 0.503, right: 0.5475, lean: [-0.53, -0.2], tint: '#F9F0D8', planks: '#D2B9A2' },
  },
  school: {
    soil: '#DBDEEC',
    cut: 0.93,
    clear: 0.26,
    wave: 1,
    mouth: {
      left: 0.5055,
      right: 0.5959,
      lean: [-1.2, -0.7],
      tint: '#F8F8FA',
      rim: { left: 0.004, right: 0.004, color: '#C6C8E4' },
    },
  },
  salon: {
    soil: '#2D3447',
    cut: 0.88,
    clear: 0.27,
    wave: 0.2,
    mouth: { left: 0.475, right: 0.5245, lean: [-0.2, 0.2], tint: '#685D6D' },
  },
  hall: {
    soil: '#54626F',
    cut: 0.8,
    clear: 0.3,
    wave: 0.2,
    mouth: { left: 0.4742, right: 0.5142, lean: [0, 0.37], tint: '#AC9183' },
  },
}
