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
}
export interface Terrain {
  /** Цвет земли у нижнего края рисунка: наша земля начинается с него. */
  soil: string
  /** До какой доли высоты виден рисунок района. */
  cut: number
  /** Где на этой линии дорога: левый и правый край, доли ширины. */
  road: readonly [number, number]
  /** Наклон краёв дороги на рисунке. */
  lean?: readonly [number, number]
  /** Где дорога на самом деле, если road задаёт только её середину. */
  mouth?: Mouth
  /** Сколько неба под названием, доля высоты. */
  clear: number
  /** Холмистость: 1 холмы, 0 ровно. */
  wave: number
  /** Вместо гребней холмов тротуары. */
  kerb?: boolean
  /** После какого шага дорогу пересекает вода. */
  river?: { after: string; kind: 'stream' | 'canal' }
}
const plain = { cut: 0.86, road: [0.482, 0.604], clear: 0.2 } as const

export const terrains: Record<DistrictId, Terrain> = {
  tea: {
    soil: '#D1E3B8',
    cut: 0.86,
    road: [0.4814, 0.6027],
    lean: [-0.46, 0.6],
    clear: 0.3,
    wave: 1,
    river: { after: '0.09', kind: 'stream' },
  },
  market: {
    soil: '#F8C55D',
    ...plain,
    cut: 0.895,
    clear: 0.09,
    wave: 0.16,
    kerb: true,
    mouth: { left: 0.3542, right: 0.6451, lean: [-0.82, 0.82], tint: '#FFF3D7' },
    river: { after: '1.12', kind: 'canal' },
  },
  temple: {
    soil: '#93C9A2',
    ...plain,
    wave: 0.8,
    mouth: { left: 0.4085, right: 0.5833, lean: [-0.7, 0.55], tint: '#E4F0DA' },
  },
  port: {
    soil: '#A1D0E0',
    ...plain,
    wave: 0.4,
    mouth: { left: 0.3653, right: 0.6339, lean: [-0.57, 0.57], tint: '#F3ECDE' },
  },
  school: {
    soil: '#DBD7ED',
    ...plain,
    wave: 1,
    mouth: { left: 0.4829, right: 0.5997, lean: [-0.95, 0.35], tint: '#F6F3FB' },
  },
  salon: {
    soil: '#2A2B62',
    ...plain,
    cut: 0.79,
    clear: 0.12,
    wave: 0.2,
    mouth: { left: 0.4502, right: 0.5498, lean: [-0.54, 0.54], tint: '#7B6397' },
  },
  hall: {
    soil: '#314868',
    ...plain,
    cut: 0.862,
    clear: 0.1,
    wave: 0.2,
    mouth: { left: 0.4025, right: 0.5968, lean: [-0.54, 0.54], tint: '#9E8082' },
  },
}
