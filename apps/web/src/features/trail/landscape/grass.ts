// Трава и цветы: кучками у обочины, а не по всей странице.
import { walk } from '../layout/geometry.ts'
import { type Art, round, stroke } from './drawings/brush.ts'
import { flowers, tuft } from './drawings/greenery.ts'
import { type Ground, touches } from './ground.ts'
import { mouthBoxes } from './mouth.ts'
import { widthAt } from './road-band.ts'

const LOOSE = 26

export function drawGrass(ground: Ground): Art {
  return alongRoad(ground) + (ground.layout.frame.phone ? '' : overPage(ground))
}

/** Один пучок: трава, волна или черта на плитке. */
function mark(x: number, y: number, { terrain, look, random }: Ground): Art {
  if (terrain.kerb)
    return stroke(
      `M${round(x)} ${round(y)}h22M${round(x + 28)} ${round(y)}h14M${round(x + 10)} ${round(y + 10)}h26`,
      look.mark,
      4,
    )
  if (look.dash) return stroke(`M${round(x)} ${round(y)}${look.dash}`, look.mark, 4)
  return tuft(x, y, 0.75 + random() * 0.45, look.mark)
}
const bloomOf = ({ look, terrain }: Ground, i: number): string | null =>
  (!terrain.kerb && look.bloom?.[i % 3]) || null

function alongRoad(ground: Ground): Art {
  const { layout, wings, scenes, random } = ground
  const { road, length, vista, sizes, frame, hard } = layout
  const mouth = mouthBoxes(vista)
  let art = ''
  for (let l = 60, i = 0; l < length - 300; l += 74 + random() * 70, i++) {
    const { x: roadX, y: roadY, tx, ty } = walk(road, l)
    const side = i % 2 ? 1 : -1
    const away = widthAt(l, vista, sizes, frame) / 2 + 30 + random() * 26
    const x = roadX - ty * side * away
    const y = roadY + tx * side * away + 8
    const box = { x: x - 24, y: y - 20, w: 48, h: 28 }
    if ([hard, wings, scenes, mouth].some((list) => touches(box, list))) continue
    art += mark(x, y, ground)
    if (random() < 0.7) art += mark(x + side * 22 * -ty, y + 9, ground)
    const bloom = bloomOf(ground, i)
    if (bloom && i % 4 === 1) art += flowers(x - ty * side * 34, y + 4, 0.9, bloom)
  }
  return art
}

function overPage(ground: Ground): Art {
  const { layout, left, height, busy, wings, random } = ground
  let art = ''
  for (let i = 0; i < LOOSE; i++) {
    const x = left + 30 + random() * (layout.frame.page - 60)
    const y = 120 + random() * (height - 260)
    const box = { x: x - 26, y: y - 20, w: 60, h: 34 }
    if (touches(box, busy) || touches(box, wings)) continue
    art += mark(x, y, ground) + mark(x + 20, y + 8, ground)
    const bloom = bloomOf(ground, i)
    if (bloom && i % 3 === 0) art += flowers(x + 44, y - 2, 0.9, bloom)
  }
  return art
}
