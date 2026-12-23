// Ручей или канал и мост через него.
import type { Point } from '../layout/geometry.ts'
import type { RoadLayout, Stream } from '../layout/types.ts'
import { type Art, rect, repeat, round, stroke } from './drawings/brush.ts'
import type { Ground } from './ground.ts'
import { band } from './road-band.ts'
import { mix } from './tones.ts'

const isCanal = ({ terrain }: Ground) => terrain.river?.kind === 'canal'

export function drawWater(ground: Ground): Art {
  const { stream, frame } = ground.layout
  if (!stream) return ''
  const { left, right } = ground
  const canal = isCanal(ground)
  const points: Point[] = []
  for (let x = left - 30; x <= right + 30; x += 24) points.push({ x, y: stream.lineY(x) })
  const width = canal ? () => stream.wide : ({ x }: Point) => stream.wide * (1 + Math.sin(x * 0.011) * 0.13)
  const layer = (color: string, dy: number, size: (point: Point) => number) =>
    `<path fill="${color}"${dy ? ` transform="translate(0 ${dy})"` : ''} d="${band(points, size)}"/>`
  return (
    layer(canal ? '#B78C78' : mix('ground2', '#5d8a5c', 34), -7, (p) => width(p) + (canal ? 22 : 12)) +
    layer(canal ? '#E9CDBB' : mix('ground', '#fff', 26), 7, (p) => width(p) + (canal ? 14 : 6)) +
    layer('#8FC3D2', 0, width) +
    layer('#A6D3DD', 6, (p) => width(p) * 0.56) +
    repeat(Math.round(frame.page / 130), (i) => {
      const x = left + 60 + i * 130 + ((i * 37) % 50)
      const y = stream.lineY(x) + ((((i * 29) % 40) - 18) * stream.wide) / 90
      return stroke(`M${round(x)} ${round(y)}h${26 + ((i * 13) % 34)}`, '#CBE8EC', 4)
    })
  )
}

/** Доски настила, столбы, перила. */
type Planks = readonly [plank: string, post: string, rail: string]
const STONE: Planks = ['#D9C3B2', '#B99E8C', '#EFE0D2']
const TIMBER: Planks = ['#C1936A', '#8F694D', '#D8AB74']
const POSTS = 4

export function drawBridge(ground: Ground): Art {
  const { stream } = ground.layout
  if (!stream) return ''
  const planks = isCanal(ground) ? STONE : TIMBER
  const { length, width } = bridgeSize(ground.layout, stream)
  const angle = (Math.atan2(stream.ty, stream.tx) * 180) / Math.PI
  const count = Math.round(length / 15)
  const [back, front] = [-1, 1].sort((a, b) => stream.tx * a - stream.tx * b) as [number, number]
  const railing = (side: number) => drawRailing(stream, { side, length, width, planks })
  const deck =
    rect(-length / 2, -width / 2, length, width, planks[1], 6) +
    repeat(count, (i) =>
      rect(
        -length / 2 + (i * length) / count + 1,
        -width / 2 + 3,
        length / count - 2,
        width - 6,
        i % 2 ? planks[0] : planks[2],
        2,
      ),
    )
  const turn = `translate(${round(stream.x)} ${round(stream.y)}) rotate(${round(angle)})`
  return `${railing(back)}<g transform="${turn}">${deck}</g>${railing(front)}`
}
const bridgeSize = ({ frame, sizes }: RoadLayout, { wide, ty }: Stream) => ({
  length: wide / Math.max(0.45, Math.abs(ty)) + (frame.phone ? 34 : 52),
  width: sizes.road + 18,
})

function drawRailing(
  { x, y, tx, ty }: Stream,
  { side, length, width, planks }: { side: number; length: number; width: number; planks: Planks },
): Art {
  const nx = (-ty * side * width) / 2
  const ny = (tx * side * width) / 2
  const at = (u: number) => [x + nx + tx * u, y + ny + ty * u] as const
  const [x1, y1] = at(-length / 2)
  const [x2, y2] = at(length / 2)
  return (
    repeat(POSTS + 1, (i) => {
      const [px, py] = at(-length / 2 + (length * i) / POSTS)
      return rect(px - 4, py - 28, 8, 32, planks[1], 3)
    }) +
    stroke(`M${round(x1)} ${round(y1 - 26)}L${round(x2)} ${round(y2 - 26)}`, planks[2], 8) +
    stroke(`M${round(x1)} ${round(y1 - 12)}L${round(x2)} ${round(y2 - 12)}`, planks[0], 5)
  )
}
