// Входные признаки KataGo V7 (22 пространственных плоскости и 19 общих чисел) и симметрия доски.
import { type Grid, otherSide, type Side, WHITE } from '@tropa/go'

export const SPATIAL_CHANNELS = 22
export const GLOBAL_CHANNELS = 19

/** Восемь поворотов и отражений квадрата: убирают перекос малой сети и однообразие дебютов. */
export function symIndex(x: number, y: number, size: number, sym: number): number {
  let sx = x
  let sy = y
  if (sym & 1) [sx, sy] = [sy, sx]
  if (sym & 2) sx = size - 1 - sx
  if (sym & 4) sy = size - 1 - sy
  return sy * size + sx
}

/** Быстрая проверка прямой лестницы: убегающая группа на каждом шаге остаётся с одним дыханием. */
function isSimpleLadder(grid: Grid, target: number): boolean {
  const prey = grid.cells[target]! as Side
  const hunter = otherSide(prey)
  let nodes = 0
  const checkAtari = (current: Grid, at: number): boolean => {
    if (++nodes > 24) return false
    const group = current.group(at)
    if (group.liberties.size !== 1) return group.liberties.size === 0
    for (const stone of group.stones)
      for (const step of current.around) {
        const near = stone + step
        if (current.cells[near] !== hunter || current.liberties(near, 2) !== 1) continue
        const capture = [...current.group(near).liberties][0]!
        const after = current.copy()
        if (after.play(capture, prey) >= 0 && after.liberties(at, 3) >= 2) return false
      }
    const escape = [...group.liberties][0]!
    const escaped = current.copy()
    if (escaped.play(escape, prey) < 0) return true
    const after = escaped.group(at)
    if (after.liberties.size >= 3) return false
    if (after.liberties.size === 1) return true
    for (const lib of after.liberties) {
      const chased = escaped.copy()
      if (chased.play(lib, hunter) < 0) continue
      if (chased.cells[at] !== prey) return true
      if (chased.liberties(at, 3) === 1 && checkAtari(chased, at)) return true
    }
    return false
  }
  return checkAtari(grid, target)
}

function markLadders(
  grid: Grid,
  pla: Side,
  sym: number,
  spatial: Float32Array,
): void {
  const { size, cells } = grid
  const opp = otherSide(pla)
  const solved = new Map<number, boolean>()
  const working = new Set<number>()
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const idx = grid.index(x, y)
      const color = cells[idx]!
      if (color !== pla && color !== opp) continue
      const libs = grid.liberties(idx, 4)
      if (libs !== 1 && libs !== 2) continue
      const group = grid.group(idx)
      const head = Math.min(...group.stones)
      let caught = solved.get(head)
      if (caught === undefined) {
        caught = false
        if (libs === 1) caught = isSimpleLadder(grid, idx)
        else {
          const chaser = otherSide(color as Side)
          for (const lib of group.liberties) {
            const next = grid.copy()
            if (next.play(lib, chaser) < 0) continue
            if (next.cells[idx] !== color || (next.liberties(idx, 3) === 1 && isSimpleLadder(next, idx))) {
              caught = true
              if (color === opp) working.add(lib)
            }
          }
        }
        solved.set(head, caught)
      }
      if (!caught) continue
      const base = symIndex(x, y, size, sym) * SPATIAL_CHANNELS
      spatial[base + 14] = 1
      spatial[base + 15] = 1
      spatial[base + 16] = 1
    }
  for (const move of working) {
    const [wx, wy] = grid.coords(move)
    spatial[symIndex(wx, wy, size, sym) * SPATIAL_CHANNELS + 17] = 1
  }
}

export function fillFeatures(
  grid: Grid,
  pla: Side,
  komi: number,
  sym: number,
  spatial: Float32Array,
  global: Float32Array,
): void {
  const { size, cells, ko, recent, passes } = grid
  const area = size * size
  const opp = otherSide(pla)
  spatial.fill(0, 0, area * SPATIAL_CHANNELS)
  global.fill(0, 0, GLOBAL_CHANNELS)
  const owned = grid.area()
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const idx = grid.index(x, y)
      const base = symIndex(x, y, size, sym) * SPATIAL_CHANNELS
      spatial[base] = 1
      const color = cells[idx]!
      if (color === pla) spatial[base + 1] = 1
      else if (color === opp) spatial[base + 2] = 1
      if (color === pla || color === opp) {
        const libs = grid.liberties(idx, 4)
        if (libs <= 3) spatial[base + 2 + libs] = 1
      }
      if (idx === ko) spatial[base + 6] = 1
      if (owned[idx] === pla) spatial[base + 18] = 1
      else if (owned[idx] === opp) spatial[base + 19] = 1
    }
  markLadders(grid, pla, sym, spatial)
  for (let step = 1; step <= Math.min(5, recent.length); step++) {
    const move = recent[recent.length - step]!
    if (move < 0) global[step - 1] = 1
    else {
      const [mx, my] = grid.coords(move)
      spatial[symIndex(mx, my, size, sym) * SPATIAL_CHANNELS + 8 + step] = 1
    }
  }
  const selfKomi = pla === WHITE ? komi : -komi
  global[5] = selfKomi / 20
  if (passes >= 1) global[14] = 1
  const floor = area % 2 === 0 ? Math.floor(selfKomi / 2) * 2 : Math.floor((selfKomi - 1) / 2) * 2 + 1
  const delta = Math.max(0, Math.min(2, selfKomi - floor))
  global[18] = delta < 0.5 ? delta : delta < 1.5 ? 1 - delta : delta - 2
}
