// Как камни лежат в чаше и в крышке, если смотреть сверху: слоями, нижние у стенки, верхние посередине.

/** Все величины в долях радиуса чаши. */
export interface Lying {
  x: number
  y: number
  /** Нижний слой 0. */
  layer: number
  /** Наклон: насколько камень сплющен для глаза и в какую сторону. */
  squash: number
  toward: number
}
/** Внутренний край чаши. */
export const INSIDE = 0.81
/** Радиус камня в чаше и в крышке: крышка меньше, а камни те же. */
export const STONE = { bowl: 0.215, lid: 0.25 }

/** Полная чаша. Слой это кольца камней: сколько в кольце и как далеко оно от середины. */
const HEAP = [
  [
    { count: 9, far: 0.56 },
    { count: 4, far: 0.24 },
  ],
  [
    { count: 9, far: 0.53 },
    { count: 4, far: 0.23 },
  ],
  [{ count: 4, far: 0.36 }],
]
export function heap(random: (i: number) => number): Lying[] {
  let i = 0
  return HEAP.flatMap((rings, layer) => {
    const lying = rings.flatMap(({ count, far }, ring) =>
      Array.from({ length: count }, (_, k) => {
        const at = i++
        const angle = layer * 0.35 + ring * 0.5 + ((k + (random(at) - 0.5) * 0.5) * 2 * Math.PI) / count
        const away = Math.min(far * (1 + (random(at + 50) - 0.5) * 0.3), INSIDE - STONE.bowl - 0.01)
        const squash = 1 - 0.16 * random(at + 130)
        const place = { x: Math.cos(angle) * away, y: Math.sin(angle) * away }
        return { ...place, layer, squash, toward: angle, order: random(at + 210) }
      }),
    )
    // Соседи ложатся вперемешку, иначе ряд похож на лепестки.
    return lying.sort((a, b) => a.order - b.order)
  })
}

/** Сначала камни ложатся на дно, потом на них. Новый камень не сдвигает прежние. */
const LID = [
  { count: 1, far: 0 },
  { count: 6, far: 0.52 },
  { count: 3, far: 0.29 },
  { count: 6, far: 0.42 },
  { count: 3, far: 0.18 },
]
const LAYER = [0, 0, 1, 1, 2]
export const MOST_IN_LID = LID.reduce((sum, { count }) => sum + count, 0)
export function lidful(count: number, random: (i: number) => number): Lying[] {
  const all = LID.flatMap(({ count: ring, far }, row) =>
    Array.from({ length: ring }, (_, k) => {
      const at = row * 7 + k
      // Через один: пленные не выстраиваются в дугу.
      const step = ring === 6 ? (k * 5 + Math.floor(k / 3)) % 6 : k
      const angle = 0.7 + row * 0.55 + ((step + (random(at) - 0.5) * 0.16) * 2 * Math.PI) / ring
      const off = far * (1 + (random(at + 50) - 0.5) * 0.08)
      return { x: Math.cos(angle) * off, y: Math.sin(angle) * off, layer: LAYER[row]!, squash: 1, toward: 0 }
    }),
  )
  return all.slice(0, Math.min(count, MOST_IN_LID))
}
