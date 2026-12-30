// Весь пейзаж под дорогой. Собирается строкой: в нём тысячи фигур, и после рисования он не меняется.
import type { District } from '@tropa/content'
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
import { drawShore } from './mouth-trim.ts'
import { behindGlass } from './glass.ts'
import { drawRoad } from './road.ts'
import { mix } from './tones.ts'
import { drawBridge, drawWater } from './water.ts'

/** id отличает заливки: при переходе на странице сразу два пейзажа. glass: сквозь какое стекло всё видно. */
export function drawLandscape(
  district: District,
  layout: RoadLayout,
  { height, id, glass }: { height: number; id: string; glass: string | null },
): Art {
  const look = looks[district.id]
  const tint = terrains[district.id].mouth.tint
  const ground = groundOf(district, layout, { terrain: terrains[district.id], look, height })
  const crests = crestsOf(ground)
  const shore = drawShore(ground, terrains[district.id].soil)
  const land =
    drawHills(crests, ground, id) + shore + drawWater(ground) + drawRoad(layout, id) + drawBridge(ground)
  placeBranchScenes(ground)
  placeLargeScenes(crests, ground)
  const { x, y, scale } = layout.gate
  if (look.end) ground.standing.push({ y, art: place(x, y, scale, look.end()) })
  const grass = drawGrass(ground)
  const standing = ground.standing.sort((a, b) => a.y - b.y).map(({ art }) => art)
  const { page } = layout.frame
  const fades = soilFade(terrains[district.id].soil, id) + roadFade(layout, id, tint)
  const art =
    `<svg class="scape" width="${page}" height="${height}" viewBox="${ground.left} 0 ${page} ${height}" ` +
    `aria-hidden="true"><defs>${gradients(id, look.lit ?? 20)}${fades}</defs>${land + grass + standing.join('')}</svg>`
  return glass ? behindGlass(art, glass) : art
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
/** Под рисунком дорога того же цвета, что на нём, ниже своего. */
function roadFade({ vista }: RoadLayout, id: string, tint: string): Art {
  const reach = mouthReach(vista)
  const place = `gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="0" y2="${round(reach)}"`
  return (
    `<linearGradient id="road${id}" ${place}><stop offset="0" stop-color="${tint}"/>` +
    `<stop offset="1" style="stop-color:var(--road)"/></linearGradient>`
  )
}
const soilFade = (soil: string, id: string): Art =>
  `<linearGradient id="soil${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${soil}"/>` +
  `<stop offset=".45" stop-color="${soil}" stop-opacity=".55"/>` +
  `<stop offset="1" stop-color="${soil}" stop-opacity="0"/></linearGradient>`
const gradient = (id: string, stops: [offset: string, color: string][]): Art => {
  const list = stops.map(([offset, color]) => `<stop offset="${offset}" style="stop-color:${color}"/>`)
  return `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${list.join('')}</linearGradient>`
}
