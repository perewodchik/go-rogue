// Чем районы отличаются на местности: где на рисунке кончается дорога и что она пересекает.
import type { DistrictId } from '@tropa/content'

export interface Terrain {
  /** До какой доли высоты виден рисунок района. */
  cut: number
  /** Где на этой линии дорога: левый и правый край, доли ширины. */
  road: readonly [number, number]
  /** Наклон краёв дороги на рисунке. */
  lean?: readonly [number, number]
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
    cut: 0.86,
    road: [0.4814, 0.6027],
    lean: [-0.46, 0.6],
    clear: 0.3,
    wave: 1,
    river: { after: '0.09', kind: 'stream' },
  },
  market: {
    ...plain,
    cut: 0.895,
    clear: 0.09,
    wave: 0.16,
    kerb: true,
    river: { after: '1.12', kind: 'canal' },
  },
  temple: { ...plain, wave: 0.8 },
  port: { ...plain, wave: 0.4 },
  school: { ...plain, wave: 1 },
  salon: { ...plain, clear: 0.1, wave: 0.2 },
}
