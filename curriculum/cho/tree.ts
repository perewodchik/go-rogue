// Дерево ответов: что отвечает соперник на каждый ход решающего.
//
// Верный ход держит лучший исход. На него соперник отвечает там, где ответ нужен единственный. Не осталось
// мест, где можно промахнуться: решено. На ошибку соперник отвечает лучшим ходом, и решающий играет дальше,
// пока не станет видно, что уже не выйдет: два глаза, снятая группа или группа, которой не помогут и два хода подряд.
import type { Point } from '../../packages/go/src/index.ts'
import type { Judge, Stand, Worth } from './judge.ts'
import type { Side } from './solver.ts'

export type End =
  /** Получилось. */
  | 'done'
  /** Дошло до ко. */
  | 'ko'
  /** Уже не выйдет. */
  | 'lost'
export interface Answer {
  /** Ход верный: лучший исход на месте. */
  good?: 1
  /** Ответ соперника. Пусто: он пасует. */
  reply?: Point
  /** Куда дальше: номер узла. */
  next?: number
  end?: End
  /** Мертва, потому что в углу выйдет изогнутая четвёрка: сама она ещё не стоит. */
  bent?: 1
  /** Два глаза живой группы: показать, почему всё. */
  eyes?: Point[][]
}
export interface Turn {
  worth: Worth
  /** else: любой ход, которого здесь нет. */
  moves: Record<string, Answer>
}

export interface Limits {
  /** Сколько своих ходов решающий делает, пока ещё можно ошибиться. */
  right: number
  /** Сколько ходов он играет после ошибки. */
  wrong: number
  /** На столько полуходов вперёд проверяем, что надежды нет. */
  hope: number
  /** Ходы, после которых в углу изогнутая четвёрка, хотя сам перебор её за ней не узнал. */
  bent?: readonly Point[]
}

export function growTree(judge: Judge, { right, wrong, hope, bent = [] }: Limits): Turn[] {
  const { me, rival, goal } = judge
  const turns: Turn[] = []
  const known = new Map<string, number>()

  /** Точная цена. Где ждут чистого решения, изогнутая четвёрка без этого сошла бы за ко. */
  const priceOf = (stand: Stand, side: Side, upTo: Worth): Worth => {
    const worth = judge.worth(stand, side, upTo)
    if (goal === 'live' || upTo !== 4 || worth !== 2) return worth
    // Сама позиция ещё не четвёрка, но к ней ведёт любой ответ.
    const isForced = () =>
      judge.options(stand, side).every((point) => priceOf(judge.move(stand, point, side)!, me, 4) >= 3)
    return judge.worth(stand, side, 3) === 3 || (side === rival && isForced()) ? 3 : 2
  }

  /** Ходы решающего и чего стоит каждый. */
  const judged = (stand: Stand, best: Worth) =>
    judge.tries(stand).map(({ point, next }) => {
      const isBent = stand === judge.start && !!point && bent.includes(point)
      return { point, next, worth: isBent ? 3 : priceOf(next, rival, best) }
    })

  const best = ([4, 3, 1] as const)
    .map((upTo) => Math.max(...judged(judge.start, upTo).map(({ worth }) => worth)) as Worth)
    .find((worth, turn) => worth >= [4, 2, 1][turn]!)
  if (!best) throw new Error('решения нет')

  const isHopeless = (stand: Stand): boolean => {
    if (judge.isTaken(stand) || judge.eyes(stand)) return true
    return judge.options(stand, me).every((point) => {
      const again = judge.move(judge.move(stand, point, me)!, null, rival)!
      return judge.worth(again, me, 1, goal === 'kill' ? hope : undefined) === 0
    })
  }

  const ending = (stand: Stand, end: End): Answer => {
    const eyes = end === 'ko' ? null : judge.eyes(stand)
    return { end, ...(eyes && { eyes }) }
  }

  /** Самое трудное сопротивление на верный ход, при котором исход не лучше прежнего. null: отвечать нечем. */
  function resist(stand: Stand, worth: Worth): { point: Point | null; next: Stand } | null {
    let found: { point: Point | null; next: Stand; ways: number; length: number } | null = null
    for (const point of judge.options(stand, rival)) {
      if (point === null) continue
      const next = judge.move(stand, point, rival)!
      if (judge.isTaken(next) || !next[4]) continue
      if (judge.worth(judge.move(next, null, me)!, rival, worth) === worth) continue
      // Слабый ответ: после него выйдет больше, чем при лучшей защите. Ко, например, превратится в чистую смерть.
      if (worth < 4 && judge.worth(next, me, 4) > worth) continue
      const ways = judge.options(next, me).filter((own) => {
        const after = judge.move(next, own, me)!
        return judge.worth(after, rival, worth) === worth
      }).length
      const length = (goal === 'kill' ? judge.distance(next, me) : null) ?? 0
      if (!found || ways < found.ways || (ways === found.ways && length > found.length))
        found = { point, next, ways, length }
    }
    return found
  }

  /** Лучший ответ на ошибку: быстрее снять или прочнее выжить. null: на настоящей доске так не ответить. */
  function punish(stand: Stand, worth: Worth): { point: Point | null; next: Stand } | null {
    let found: { point: Point | null; next: Stand; score: number } | null = null
    const replies = judge.options(stand, rival).flatMap((point) => {
      const next = judge.move(stand, point, rival)!
      return next[4] ? [{ point, next, left: priceOf(next, me, best) }] : []
    })
    const least = Math.min(...replies.map(({ left }) => left))
    if (least > worth) return null
    for (const { point, next, left } of replies) {
      if (left > least) continue
      let score = point === null ? 500 : 0
      if (goal === 'live') score += (judge.distance(next, me) ?? 99) * 4
      else if (!judge.eyes(next)) {
        // Сколько ходов решающего ещё грозят: после них соперник не может пасовать.
        score += 10
        for (const own of judge.options(next, me)) {
          const again = judge.move(judge.move(next, own, me)!, null, rival)!
          if (judge.worth(again, me, best, hope) > worth) score += 10
        }
      }
      if (!found || score < found.score) found = { point, next, score }
    }
    return found
  }

  function answer(
    stand: Stand,
    worth: Worth,
    isGood: boolean,
    left: { right: number; wrong: number },
    isAway: boolean,
  ): Answer | null {
    const good = isGood ? ({ good: 1 } as const) : {}
    // Решающий взял ко: дальше спор об угрозах, на доске его не решить.
    if ((worth === 1 || worth === 2) && stand[0].ko >= 0) return { ...good, ...ending(stand, 'ko') }
    if (isGood) {
      // Можно и пропустить ход: значит, уже решено.
      if (isAway) return { ...good, ...ending(stand, worth === 4 ? 'done' : 'ko') }
      const reply = left.right > 0 && worth !== 3 ? resist(stand, worth) : null
      if (!reply && worth === 3) return { ...good, ...ending(stand, 'done'), bent: 1 }
      if (!reply) return { ...good, ...ending(stand, worth === 4 ? 'done' : 'ko') }
      if (worth < 4 && reply.next[0].ko >= 0)
        return { ...good, reply: reply.point!, ...ending(reply.next, 'ko') }
      return { ...good, reply: reply.point!, next: turnOf(reply.next, worth, left) }
    }
    if (judge.isTaken(stand)) return ending(stand, 'lost')
    const reply = punish(stand, worth)
    if (!reply) return null
    const said = reply.point === null ? {} : { reply: reply.point }
    if (worth > 0 && reply.next[0].ko >= 0) return { ...said, ...ending(reply.next, 'ko') }
    if (worth === 0 && isHopeless(reply.next)) return { ...said, ...ending(reply.next, 'lost') }
    if (left.wrong <= 1 || isAway) return { ...said, ...ending(reply.next, worth ? 'ko' : 'lost') }
    return { ...said, next: turnOf(reply.next, worth, { right: 0, wrong: left.wrong - 1 }) }
  }

  function turnOf(stand: Stand, top: Worth, left: { right: number; wrong: number }): number {
    const [{ low, high, ko }, , , ply, real] = stand
    const key = [low, high, real!.low, real!.high, ko, ply, top, left.right, left.wrong].join()
    const seen = known.get(key)
    if (seen !== undefined) return seen
    const place = turns.length
    known.set(key, place)
    const turn: Turn = { worth: top, moves: {} }
    turns.push(turn)
    const isStraight = left.wrong === wrong
    for (const { point, next, worth } of judged(stand, top)) {
      // Изогнутая четвёрка тоже смерть, даже там, где можно чище.
      const isGood = isStraight && (worth === top || worth === 3)
      const rest = isGood ? { right: left.right - 1, wrong } : left
      const isAway = judge.isAway(stand, point)
      const own = next[4] && answer(next, worth, isGood, rest, isAway)
      // Нет ответа на настоящей доске: такой ход остаётся среди прочих.
      if (own) turn.moves[point ?? 'else'] = own
      else if (!point) throw new Error('на пас нет ответа')
    }
    return place
  }

  turnOf(judge.start, best, { right, wrong })
  return turns
}
