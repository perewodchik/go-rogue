// Что ещё тянется с рисунка на нашу дорогу: доски причала, снежный бортик, береговая волна.
import type { Point } from '../layout/geometry.ts'
import type { RoadLayout } from '../layout/types.ts'
import { type Art, fill, round, stroke } from './drawings/brush.ts'
import type { Ground } from './ground.ts'
import { mouthReach } from './mouth.ts'
import { roadEdges } from './road-band.ts'

const xAt = (edge: Point[], y: number): number => {
  const i = Math.max(
    1,
    edge.findIndex((point) => point.y >= y),
  )
  const [a, b] = [edge[i - 1]!, edge[i]!]
  return a.x + ((b.x - a.x) * (y - a.y)) / (b.y - a.y || 1)
}

/** Доски идут всё реже и тают: причал понемногу становится дорогой. */
export function drawPlanks(layout: RoadLayout): Art {
  const { mouth, w } = layout.vista
  if (!mouth.planks) return ''
  const [left, right] = roadEdges(layout)
  const reach = mouthReach(layout.vista)
  const gap = w * 0.0155
  let art = ''
  for (let y = 0, i = 0; y < reach; y += gap * (1 + i * 0.05), i++) {
    const fade = round((1 - y / reach) * 10) / 10
    art += stroke(
      `M${round(xAt(left, y))} ${round(y)}H${round(xAt(right, y))}`,
      mouth.planks,
      3,
      `opacity="${fade}"`,
    )
  }
  return art
}

/** Тень снежного бортика вдоль краёв: сужается и сходит на нет. */
export function drawRim(layout: RoadLayout): Art {
  const { rim } = layout.vista.mouth
  if (!rim) return ''
  const reach = mouthReach(layout.vista) * 0.8
  return roadEdges(layout)
    .map((edge, side) => {
      const wide = side ? rim.right : -rim.left
      const near = edge.filter(({ y }) => y <= reach)
      const line = (points: Point[]) => points.map(({ x, y }) => `${round(x)} ${round(y)}`).join('L')
      const far = near.map(({ x, y }) => ({ x: x + wide * (1 - Math.max(0, y) / reach), y }))
      return fill(`M${line(near)}L${line(far.reverse())}Z`, rim.color)
    })
    .join('')
}

/** Наш цвет заходит на рисунок неровным краем: волной или кочками. Дорогу на рисунке он не трогает. */
export function drawShore({ terrain, layout, left, right }: Ground, color: string): Art {
  const { shore } = terrain
  if (!shore) return ''
  const { mouth } = layout.vista
  const gap = shore === 'wave' ? 14 : 6
  const [long, tall] = shore === 'wave' ? [92, 12] : [74, 26]
  const strip = (from: number, to: number): Art => {
    let path = `M${round(from)} 6V-2`
    for (let x = from, i = 0; x < to; i++) {
      const w = Math.min(to - x, long * (1 + ((i * 37) % 50) / 100))
      path += `q${round(w / 2)} ${-tall * (1 + ((i * 53) % 60) / 100)} ${round(w)} 0`
      x += w
    }
    return fill(`${path}V6Z`, color)
  }
  return strip(left - 20, mouth.left - gap) + strip(mouth.right + gap, right + 20)
}
