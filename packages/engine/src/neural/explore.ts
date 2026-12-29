// Перебор поверх сети для разбора. Один взгляд на ход вперёд ошибается в размене камней,
// поэтому варианты проходим вглубь, а в хорошие заглядываем чаще.
import { type Grid, otherSide, type Side } from '@tropa/go'
import type { Surroundings } from '../search/think.ts'

export interface Glance {
  /** Очки и шанс того, кто ходит. */
  lead: number
  win: number
  /** Заметные ходы и доля внимания к ним. Пусто: пора пасовать. */
  moves: readonly { move: number; share: number }[]
}
export interface Sight {
  look(grid: Grid, side: Side): Glance
  /** Сколько раз пришлось спросить сеть. Знакомые позиции не в счёт. */
  asked: number
}

interface Branch {
  move: number
  share: number
  visits: number
  /** Сумма по всем заходам, с точки зрения того, кто делает этот ход. */
  lead: number
  win: number
  next: Place | null
}
interface Place {
  grid: Grid
  side: Side
  glance: Glance
  visits: number
  branches: Branch[]
}
export interface Weighed {
  move: number
  visits: number
  lead: number
}
export interface Effort {
  /** Сколько раз спросить сеть. */
  looks: number
  /** И сколько на это времени, мс. */
  ms: number
  /** Столько посмотрит и медленный телефон. */
  least: number
}

/** Знакомых позиций проходим хоть и много, но не без конца. */
const MOST_VISITS = 12
/** В остром месте думает во столько раз дольше. */
const PATIENCE = 3
/** На столько очков ход хуже ожидания, чтобы место считалось острым. */
const TROUBLE = 2
const CURIOSITY = 1.1
/** Насколько неизведанный ход считаем хуже среднего, пока его не проверили. */
const DOUBT = 0.25
/** Столько очков уже заметная разница. */
const NOTICEABLE = 8
const SCORE_WEIGHT = 0.7

function placeOf(grid: Grid, side: Side, glance: Glance): Place {
  const total = glance.moves.reduce((sum, { share }) => sum + share, 0)
  const branches = glance.moves.map(({ move, share }) => ({
    ...{ move, share: share / total },
    ...{ visits: 0, lead: 0, win: 0, next: null },
  }))
  return { grid, side, glance, visits: 1, branches }
}

/** Очки важнее шанса: и впереди, и позади компьютер продолжает играть всерьёз. */
const worthOf = (lead: number, win: number, usual: number) =>
  SCORE_WEIGHT * Math.tanh((lead - usual) / NOTICEABLE) + (1 - SCORE_WEIGHT) * (2 * win - 1)

function choose({ branches, visits, glance }: Place, usual: number): Branch {
  const unknown = worthOf(glance.lead, glance.win, usual) - DOUBT
  let best = branches[0]!
  let top = -Infinity
  for (const branch of branches) {
    const { visits: n, lead, win, share } = branch
    const worth = n ? worthOf(lead / n, win / n, usual) : unknown
    const score = worth + (CURIOSITY * share * Math.sqrt(visits)) / (1 + n)
    if (score > top) [top, best] = [score, branch]
  }
  return best
}

/** Один заход от корня до новой позиции и обратно. */
function descend(root: Place, sight: Sight): void {
  const path: Branch[] = []
  const passed: Place[] = [root]
  let place = root
  let isNew = false
  while (place.branches.length && !isNew) {
    const isRootSide = place.side === root.side
    const branch = choose(place, isRootSide ? root.glance.lead : -root.glance.lead)
    path.push(branch)
    if (!branch.next) {
      const grid = place.grid.copy()
      grid.play(branch.move, place.side)
      const side = otherSide(place.side)
      branch.next = placeOf(grid, side, sight.look(grid, side))
      isNew = true
    }
    place = branch.next
    passed.push(place)
  }
  let { lead, win } = place.glance
  for (let k = path.length - 1; k >= 0; k--) {
    lead = -lead
    win = 1 - win
    const branch = path[k]!
    branch.visits++
    branch.lead += lead
    branch.win += win
    passed[k]!.visits++
  }
}

/** Острое место: самый изученный ход оказался хуже, чем казалось, или другой обещает больше. */
function isSharp({ branches, glance }: Place): boolean {
  const mean = ({ lead, visits }: Branch) => lead / visits
  const most = branches.reduce((best, branch) => (branch.visits > best.visits ? branch : best))
  if (!most.visits) return false
  const rival = branches.some((one) => one.visits * 5 >= most.visits && mean(one) > mean(most) + TROUBLE / 2)
  return rival || mean(most) < glance.lead - TROUBLE
}

/** Ходы от самого изученного, со средним счётом того, кто ходит. */
export async function explore(
  grid: Grid,
  side: Side,
  glance: Glance,
  sight: Sight,
  { looks, ms, least }: Effort,
  { now, breathe }: Surroundings,
  signal?: AbortSignal,
): Promise<Weighed[]> {
  const root = placeOf(grid, side, glance)
  const start = now()
  const isEnough = () => {
    const isOut = sight.asked >= looks || (sight.asked >= least && now() - start >= ms)
    if (!isOut) return false
    const isLast = sight.asked >= looks * PATIENCE || now() - start >= ms * PATIENCE
    return isLast || !isSharp(root)
  }
  for (let k = 0; root.branches.length && k < looks * MOST_VISITS && !isEnough(); k++) {
    const before = sight.asked
    descend(root, sight)
    if (sight.asked === before) continue
    await breathe()
    signal?.throwIfAborted()
  }
  return root.branches
    .filter(({ visits }) => visits)
    .map(({ move, visits, lead }) => ({ move, visits, lead: lead / visits }))
    .sort((a, b) => b.visits - a.visits || b.lead - a.lead)
}
