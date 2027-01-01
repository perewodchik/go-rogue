// Быстрый точный перебор: prover.cc на C++. Собирается сам при первом запуске, нужен clang++.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, renameSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { type Side, type Solver, type Spot, TooHard } from './solver.ts'

interface Native {
  create(cells: Int8Array, area: Int32Array, stones: Int32Array, target: number): object
  solve(own: object, cells: Int8Array, ko: number, threats: number, side: number, limit: number): number
  nodes(own: object): number
}
const SOURCE = fileURLToPath(new URL('prover.cc', import.meta.url))
const FOLDER = fileURLToPath(new URL('../../.work/prover/', import.meta.url))

let native: Native | null = null
function load(): Native {
  if (native) return native
  const name = createHash('sha1').update(readFileSync(SOURCE)).update(process.version).digest('hex').slice(0, 12)
  const file = join(FOLDER, `${name}.node`)
  if (!existsSync(file)) {
    mkdirSync(FOLDER, { recursive: true })
    const include = join(dirname(dirname(process.execPath)), 'include', 'node')
    const draft = `${file}.${process.pid}`
    const flags = ['-std=c++17', '-O3', '-mcpu=native', '-shared', '-undefined', 'dynamic_lookup']
    execFileSync('clang++', [...flags, `-I${include}`, '-o', draft, SOURCE], { stdio: 'inherit' })
    // Рядом могли собирать то же самое: переименование целиком или никак.
    renameSync(draft, file)
  }
  return (native = createRequire(import.meta.url)(file) as Native)
}

/** Помнит всё, что доказал, для всех трёх расчётов одной задачи. */
export class Prover {
  private readonly own: object
  private readonly solver: Solver
  limit: number

  constructor(solver: Solver, limit = Infinity) {
    this.solver = solver
    this.limit = limit
    const { start, area, stones, target } = solver
    this.own = load().create(start.cells, Int32Array.from(area), Int32Array.from(stones), target)
  }
  get nodes(): number {
    return load().nodes(this.own)
  }

  /** За сколько полуходов снимут в найденном доказательстве. null: не снимут никогда. master: у кого угрозы. */
  length({ cells, ko, threats }: Spot, side: Side, master: Side): number | null {
    const { attacker } = this.solver
    const level = master === attacker ? threats : -threats
    const limit = Math.min(this.limit - this.nodes, 1e15)
    const found = limit > 0 ? load().solve(this.own, cells, ko, level, side === attacker ? 0 : 1, limit) : -1
    if (found < 0) throw new TooHard('не хватило позиций')
    return found ? found - 1 : null
  }
}
