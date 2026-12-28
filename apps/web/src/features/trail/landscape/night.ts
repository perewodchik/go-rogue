// Ночной пейзаж. Рисунки одни и те же: перед показом каждый их цвет проходит через тёмное стекло.
import { findTheme, multiply } from '@tropa/ui'
import type { DistrictId } from '@tropa/content'
import type { Art } from './drawings/brush.ts'

/** Днём в окнах отражается небо, ночью горит свет. Фонари и лампы не гаснут. */
const LIGHTS: Record<string, string> = {
  '#5D7189': '#E3B061',
  '#8299AE': '#F3CD86',
  '#F0C878': '#F5CF86',
  '#F9E3A8': '#FFE9B0',
  '#FFF7DC': '#FFF1CC',
}
/** Предметы стоят ближе, чем рисунок места, и видны чуть лучше. */
const NEAR = 0.3
const lift = (glass: string) =>
  `#${[1, 3, 5]
    .map((at) => parseInt(glass.slice(at, at + 2), 16))
    .map((part) => Math.round(part + (255 - part) * NEAR))
    .map((part) => part.toString(16).padStart(2, '0'))
    .join('')}`

const nightGlass = (id: DistrictId) => findTheme(id, true).dusk!
/** Цвет с рисунка места: он темнеет ровно так же, как сам рисунок. */
export const duskOf = (id: DistrictId, color: string): string => multiply(color, nightGlass(id))

/** Полупрозрачные тени и ссылки на заливки остаются как были. */
export function atNight(id: DistrictId, art: Art): Art {
  const glass = lift(nightGlass(id))
  return art.replace(
    /(?<!\()#(?:[\da-f]{6}|[\da-f]{3})(?![\da-f])/gi,
    (color) => LIGHTS[color.toUpperCase()] ?? multiply(color, glass),
  )
}
