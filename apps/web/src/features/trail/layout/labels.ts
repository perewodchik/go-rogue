// Подпись встаёт туда, где меньше всего мешает. Три прохода: поздние подписи двигают ранние.
import { halfOf } from './arcs.ts'
import type { Frame } from './frame.ts'
import { around, type Box, cross, near } from './geometry.ts'
import { measureLabel, type Ruler } from './ruler.ts'
import type { Obstacle, PlacedStop, Side, Tag, TaggedStop } from './types.ts'

const PASSES = 3
/** Насколько узкой может стать подпись. Первая ширина лучшая. */
const WIDTHS = { phone: [1, 0.72, 0.86, 0.6], wide: [1, 1.3, 0.8] }

type Spot = readonly [x: number, y: number, how: Side]
type SpotFor = (w: number, h: number) => Spot

/** Места вокруг камня, от лучшего к худшему. */
function spotsOf({ x, y, r, tx }: PlacedStop, phone: boolean, half: number): SpotFor[] {
  const gap = r + 14
  const corner = r * 0.7 + 7
  const outward = Math.sign(x) || 1
  /** Куда дорога уходит вниз. */
  const downhill = Math.sign(tx)
  const beside = (side: number, dy = 0): SpotFor =>
    side > 0 ? (_, h) => [x + gap, y - h / 2 + dy, 'r'] : (w, h) => [x - gap - w, y - h / 2 + dy, 'l']
  const below: SpotFor = (w) => [x - w / 2, y + gap + 4, 'c']
  const above: SpotFor = (w, h) => [x - w / 2, y - gap - h, 'c']
  const diagonal =
    (sx: number, sy: number): SpotFor =>
    (w, h) => [
      sx > 0 ? x + corner : x - corner - w,
      sy > 0 ? y + corner + 4 : y - corner - h,
      sx > 0 ? 'r' : 'l',
    ]
  const out = (dy?: number) => beside(outward, dy)
  const inn = (dy?: number) => beside(-outward, dy)
  const list =
    Math.abs(tx) > 0.55
      ? [
          ...[diagonal(downhill, -1), diagonal(-downhill, 1), above, below, out(), inn()],
          ...[out(-30), out(30), inn(-30), inn(30)],
        ]
      : [
          ...[out(), out(-22), out(22), inn(), inn(-24), inn(24)],
          ...[diagonal(outward, -1), diagonal(outward, 1), diagonal(-outward, -1), diagonal(-outward, 1)],
          ...[below, above],
        ]
  return phone ? [...list, ...phoneSpots(out, inn), ...overEdge(x, y, gap, outward, half)] : list
}

type Beside = (dy: number) => SpotFor
/** На телефоне тесно: подпись может стоять рядом с камнем заметно выше или ниже. */
const phoneSpots = (out: Beside, inn: Beside): SpotFor[] => [
  ...[out(-42), out(42), inn(-42), inn(42)],
  ...[out(-60), out(60)],
]
/** Над камнем и под ним, но сдвинута к краю страницы: у середины её теснят соседние камни. */
function overEdge(x: number, y: number, gap: number, outward: number, half: number): SpotFor[] {
  const how = outward > 0 ? 'r' : 'l'
  const shifted = (w: number) => (outward > 0 ? Math.min(x, half - w) : Math.max(x - w, -half))
  return [(w) => [shifted(w), y + gap + 4, how], (w, h) => [shifted(w), y - gap - h, how]]
}

export function layLabels(
  stops: PlacedStop[],
  { frame, ruler, hard, soft }: { frame: Frame; ruler: Ruler; hard: Obstacle[]; soft: Box[] },
): TaggedStop[] {
  const { phone } = frame
  const half = halfOf(frame)
  const text = phone ? { title: 14, small: 14, max: 120 } : { title: 17, small: 14, max: 172 }
  const stonesWith = (room: number): Obstacle[] =>
    stops.map(({ id, x, y, r }) => ({ ...around(x, y, r + room), owner: id }))
  const stones = stonesWith(30)
  /** На телефоне тесно: рядом с камнем стоять можно, а на нём нельзя. */
  const solid = phone ? stonesWith(4) : []
  const taken = new Map<string, Obstacle>()
  const tags = new Map<string, Tag>()

  const sizesFor = (stop: PlacedStop) =>
    (phone ? WIDTHS.phone : WIDTHS.wide).map((share) => {
      const title = measureLabel(ruler, stop.title, text.title, text.max * share)
      const lines = [title]
      for (const small of [stop.small, stop.notes?.text])
        if (small) lines.push(measureLabel(ruler, small, text.small, text.max * share))
      return { w: Math.max(...lines.map(({ w }) => w)), h: lines.reduce((sum, { h }) => sum + h, 0) }
    })
  const measured = new Map(
    stops.map((stop) => [stop.id, { sizes: sizesFor(stop), spots: spotsOf(stop, phone, half) }]),
  )

  const place = (stop: PlacedStop) => {
    const old = taken.get(stop.id)
    if (old) hard.splice(hard.indexOf(old), 1)
    const [hardNear, stonesNear] = [near(hard, stop.y, 260), near(stones, stop.y, 260)]
    const solidNear = near(solid, stop.y, 260)
    const softNear = near(soft, stop.y, 260)
    const covered = (list: Obstacle[], box: Box) =>
      list.reduce((sum, other) => sum + (other.owner === stop.id ? 0 : cross(box, other)), 0)
    let best = { cost: Infinity, x: 0, y: 0, w: 0, h: 0, how: 'c' as Side }
    const { sizes, spots } = measured.get(stop.id)!
    sizes.forEach(({ w, h }, narrower) => {
      spots.forEach((spot, i) => {
        const [x, y, how] = spot(w, h)
        const box = { x, y, w, h }
        const outside = Math.max(0, -half - x) + Math.max(0, x + w - half)
        const cost =
          i * 60 +
          narrower * 45 +
          (how === 'c' ? 420 : 0) +
          outside * 4000 +
          covered(hardNear, box) * (phone ? 40 : 8) +
          covered(solidNear, box) * 40 +
          covered(stonesNear, box) * 1.5 +
          covered(softNear, box) * 0.14
        if (cost < best.cost) best = { ...box, how, cost }
      })
    })
    const { x, y, w, h, how } = best
    const box = { x: x - 8, y: y - 6, w: w + 16, h: h + 12 }
    hard.push(box)
    taken.set(stop.id, box)
    tags.set(stop.id, { x, y, w, h, how })
  }
  for (let pass = 0; pass < PASSES; pass++) stops.forEach(place)
  return stops.map((stop) => ({ ...stop, tag: tags.get(stop.id)! }))
}
