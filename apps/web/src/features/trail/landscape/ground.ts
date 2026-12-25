// Что уже занято на странице: дорога, шаги, подписи, а потом и поставленные сцены.
import type { District } from '@tropa/content'
import { type Box, cross, grow } from '../layout/geometry.ts'
import { mouthBoxes } from './mouth.ts'
import type { RoadLayout } from '../layout/types.ts'
import type { Terrain } from '../terrain.ts'
import type { Art } from './drawings/brush.ts'
import type { Look } from './looks.ts'
import { randomFrom } from './tones.ts'

/** Гребень холма или край тротуара. */
export interface Crest {
  x: number
  y: number
  kind: 'first' | 'section' | 'middle' | 'last'
  /** Высота гребня в точке. */
  lineY: (x: number) => number
  /** С какой стороны стоит крупная сцена. */
  side?: number
}
/** Место за гребнем, где стоят дома или деревья. */
export interface Wing extends Box {
  crest: number
}
export interface Ground {
  layout: RoadLayout
  terrain: Terrain
  look: Look
  /** Номер района: от него зависят случайные числа и форма холмов. */
  stage: number
  height: number
  /** Края страницы. */
  left: number
  right: number
  busy: Box[]
  wings: Wing[]
  /** Крупные сцены, уже поставленные на свободные места. */
  scenes: Box[]
  /** Что стоит на земле: дальнее рисуется раньше ближнего. */
  standing: { y: number; art: Art }[]
  random: () => number
}
export function groundOf(
  district: District,
  layout: RoadLayout,
  { terrain, look, height }: { terrain: Terrain; look: Look; height: number },
): Ground {
  const { frame, hard, soft, vista } = layout
  return {
    layout,
    terrain,
    look,
    height,
    stage: district.stage,
    left: -frame.center,
    right: frame.page - frame.center,
    busy: [
      ...hard.filter(({ line }) => !line).map((box) => grow(box, 10)),
      ...soft.map((box) => grow(box, 12)),
      ...mouthBoxes(vista),
    ],
    wings: [],
    scenes: [],
    standing: [],
    random: randomFrom(district.stage * 97 + 41),
  }
}
export const touches = (box: Box, list: readonly Box[]): boolean =>
  list.some((other) => cross(other, box) > 0)

/** Сколько пустого места вокруг, до 60. */
export function roomAround(box: Box, list: readonly Box[]): number {
  let room = 60
  for (const other of list) {
    const side = Math.max(
      other.x - box.x - box.w,
      box.x - other.x - other.w,
      other.y - box.y - box.h,
      box.y - other.y - other.h,
    )
    if (side < room) {
      room = side
      if (room <= 0) return 0
    }
  }
  return room
}
