// Образцы тропы и линейка из записанных замеров: раскладку можно посчитать без браузера.
import { type District, districts } from '@tropa/content'
import { i18n } from '@tropa/i18n'
import { readGolden } from '../../../../../tests/support/golden.ts'
import { STATES } from '../../../../../tests/support/states.ts'
import type { Saved } from '../../model/index.ts'
import { frameOf, vistaOf } from './layout/frame.ts'
import { layRoad } from './layout/lay-road.ts'
import type { Ruler } from './layout/ruler.ts'
import { stopsOf } from './stops.ts'
import { terrains } from './terrain.ts'

const WIDTHS = [390, 700, 820, 1071, 1366, 1600, 1920]
export interface Sample {
  district: District
  width: number
}
/** Каждый район с уроками на каждой ширине окна. */
export const samples = districts
  .filter(({ steps }) => steps.length)
  .flatMap((district) => WIDTHS.map((width): Sample => ({ district, width })))
export const named = samples.map((sample) => [`${sample.district.id} ${sample.width}`, sample] as const)

const widths = readGolden<Record<string, number>>('text-widths')
const boxes = readGolden<Record<string, [number, number, number, number]>>('scene-boxes')
const ruler: Ruler = {
  text(text, size) {
    // Мелкие подписи измерены в 13 px, теперь они 14: пересчитываем.
    const small = widths[`800|13px|${text}`]
    const about = small ? (small * size) / 13 : text.length * size * 0.56
    return widths[`800|${size}px|${text}`] ?? about
  },
  scene(look) {
    const [x, y, w, h] = boxes[look]!
    return { x, y, w, h }
  },
}
const state = STATES[5]!.state as Saved

/** Раскладка, какой её видит игрок. */
export function lay({ district, width }: Sample) {
  const frame = frameOf(width)
  const terrain = terrains[district.id]
  return layRoad(
    stopsOf(state, district, i18n.now),
    { frame, vista: vistaOf(frame, terrain), terrain },
    ruler,
  )
}
