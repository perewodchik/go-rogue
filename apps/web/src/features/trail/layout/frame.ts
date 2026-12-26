// Место на странице: справа карточка шага, слева на широком окне такое же поле, между ними дорога.
import type { Mouth, Terrain } from '../terrain.ts'

export interface Frame {
  /** Ширина страницы, поля слева, колонки справа, места под дорогу. */
  page: number
  left: number
  right: number
  width: number
  /** Середина дороги. */
  center: number
  phone: boolean
}
export function frameOf(page: number): Frame {
  const right = page >= 1240 ? 364 : 0
  const left = page >= 1560 ? right : 0
  const width = page - left - right
  return { page, left, right, width, center: Math.round(left + width / 2), phone: page <= 760 }
}

/** Какой величины камни, дорога и промежутки. */
export interface Sizes {
  stone: number
  duel: number
  boss: number
  /** Промежуток между шагами по дороге. */
  step: number
  /** Радиус дуги. */
  arc: number
  road: number
  /** Величина сценок. */
  scene: number
  /** Камень на ветке и промежуток между ними. */
  branch: number
  branchGap: number
}
export function sizesOf({ phone, width }: Frame): Sizes {
  if (phone)
    return {
      stone: 34,
      duel: 45,
      boss: 58,
      step: 112,
      arc: 125,
      road: 74,
      scene: 0.56,
      branch: 25,
      branchGap: 53,
    }
  if (width < 900)
    return {
      stone: 38,
      duel: 50,
      boss: 62,
      step: 136,
      arc: 175,
      road: 88,
      scene: 0.82,
      branch: 30,
      branchGap: 70,
    }
  return { stone: 41, duel: 54, boss: 66, step: 148, arc: 215, road: 98, scene: 1, branch: 32, branchGap: 76 }
}

/** Рисунок района: где он лежит, до какой высоты виден и где на нём кончается дорога. */
export interface Vista {
  left: number
  top: number
  w: number
  h: number
  /** Высота видимой части. */
  low: number
  /** Середина и ширина дороги в нижнем крае рисунка. */
  x: number
  wide: number
  lean?: readonly [number, number]
  /** Дорога на рисунке, края в пикселях от середины дороги. */
  mouth?: Mouth
}
const ART = { w: 1344, h: 756 }
export function vistaOf(
  { page, center, phone }: Frame,
  { cut, road: [a, b], clear, lean, mouth }: Terrain,
): Vista {
  const w = Math.max(page, phone ? 760 : 1000)
  const h = (w * ART.h) / ART.w
  // Дорога рисунка над нашей: у снятых с него краёв середина точнее, чем у road.
  const middle = mouth ? (mouth.left + mouth.right) / 2 : (a + b) / 2
  const x = Math.max(page - w, Math.min(0, center - w * middle))
  const top = Math.max(0, Math.round((phone ? 116 : 236) - clear * h))
  return {
    left: Math.round(x),
    top,
    w,
    h,
    low: Math.round(top + cut * h),
    x: x + w * middle - center,
    wide: w * (b - a),
    ...(lean && { lean }),
    ...(mouth && {
      mouth: { ...mouth, left: x + w * mouth.left - center, right: x + w * mouth.right - center },
    }),
  }
}
