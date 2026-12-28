// Весь пейзаж под дорогой. Собирается строкой: в нём тысячи фигур, и после рисования он не меняется.
import type { District } from '@tropa/content'
import { findTheme } from '@tropa/ui'
import type { RoadLayout } from '../layout/types.ts'
import { terrains } from '../terrain.ts'
import { crestsOf } from './crests.ts'
import { type Art, place, round } from './drawings/brush.ts'
import { scenes } from './drawings/scenes.ts'
import { drawGrass } from './grass.ts'
import { type Ground, groundOf } from './ground.ts'
import { drawHills } from './hills.ts'
import { placeLargeScenes } from './large-scenes.ts'
import { looks } from './looks.ts'
import { mouthReach } from './mouth.ts'
import { atNight, duskOf } from './night.ts'
import { drawRoad } from './road.ts'
import { mix } from './tones.ts'
import { drawBridge, drawWater } from './water.ts'

/** id отличает заливки: при переходе на странице сразу два пейзажа. */
export function drawLandscape(
  district: District,
  layout: RoadLayout,
  { height, id, isNight }: { height: number; id: string; isNight: boolean },
): Art {
  const look = looks[district.id]
  // Земля и дорога с рисунка места темнеют вместе с ним, а не вместе с предметами.
  const own = (color: string) => (isNight ? duskOf(district.id, color) : color)
  const tint = terrains[district.id].mouth?.tint ?? findTheme(district.id).colors.road
  const paint = (art: Art) => (isNight ? atNight(district.id, art) : art)
  const ground = groundOf(district, layout, { terrain: terrains[district.id], look, height })
  const crests = crestsOf(ground)
  const land = drawHills(crests, ground, id) + drawWater(ground) + drawRoad(layout, id) + drawBridge(ground)
  placeBranchScenes(ground)
  placeLargeScenes(crests, ground)
  const grass = drawGrass(ground)
  const standing = ground.standing.sort((a, b) => a.y - b.y).map(({ art }) => art)
  const { page } = layout.frame
  const fades = soilFade(own(terrains[district.id].soil), id) + roadFade(layout, id, own(tint))
  return (
    `<svg class="scape" width="${page}" height="${height}" viewBox="${ground.left} 0 ${page} ${height}" ` +
    `aria-hidden="true"><defs>${paint(gradients(id, look.lit ?? 20))}${fades}</defs>${paint(land + grass + standing.join(''))}</svg>`
  )
}
function placeBranchScenes({ layout, standing }: Ground): void {
  for (const { branch, scene } of layout.branches) {
    const art = scenes[branch.look]?.() ?? ''
    standing.push({ y: scene.y, art: place(scene.x, scene.y, layout.sizes.scene, art) })
  }
}
const gradients = (id: string, lit: number): Art =>
  gradient(`hill0${id}`, [
    ['0', 'var(--ground)'],
    ['1', mix('ground', 'var(--ground2)', 80)],
  ]) +
  gradient(`hill${id}`, [
    ['0', mix('ground', '#fff', lit)],
    ['.3', 'var(--ground)'],
    ['1', mix('ground', 'var(--ground2)', 92)],
  ])
/** Под рисунком дорога того же цвета, что на нём, ниже своего. Днём без mouth эти цвета совпадают. */
function roadFade({ vista }: RoadLayout, id: string, tint: string): Art {
  const reach = vista.mouth ? mouthReach(vista) : NIGHT_REACH
  const place = `gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="0" y2="${round(reach)}"`
  return (
    `<linearGradient id="road${id}" ${place}><stop offset="0" stop-color="${tint}"/>` +
    `<stop offset="1" style="stop-color:var(--road)"/></linearGradient>`
  )
}
const NIGHT_REACH = 280
const soilFade = (soil: string, id: string): Art =>
  `<linearGradient id="soil${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${soil}"/>` +
  `<stop offset=".45" stop-color="${soil}" stop-opacity=".55"/>` +
  `<stop offset="1" stop-color="${soil}" stop-opacity="0"/></linearGradient>`
const gradient = (id: string, stops: [offset: string, color: string][]): Art => {
  const list = stops.map(([offset, color]) => `<stop offset="${offset}" style="stop-color:${color}"/>`)
  return `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${list.join('')}</linearGradient>`
}
