// Сама партия: доска, запись ходов, очередь, помощь. Без экрана и без соперника.
import {
  type Board,
  type Color,
  handicapPoints,
  otherColor,
  type Point,
  type Position,
  replay,
} from '@tropa/go'
import { duelRecord, getSaved, type OpenMove, saveOpenGame } from '../../model/index.ts'
import type { Seat, Terms } from './terms.ts'

export type HelpKind = 'tea' | 'sand' | 'fan'
export type Help = Partial<Record<HelpKind, number>>
/** Сколько раз за партию можно попросить каждую помощь. */
export const FULL_HELP = 3

export class Game {
  readonly terms: Terms
  readonly me: Color
  readonly rival: Color
  readonly handicap: number
  readonly komi: number
  readonly setup: Position
  /** null: у хозяина доски помощи нет. */
  readonly help: Help | null
  readonly log: OpenMove[]
  board: Board
  turn: Color
  /** Шанс человека, каким его в последний раз увидел соперник. */
  chance: number

  constructor({ terms, saved }: Seat) {
    this.terms = terms
    this.me = terms.color
    this.rival = otherColor(terms.color)
    this.handicap = saved ? saved.ho : agreedHandicap(terms)
    this.komi = this.handicap ? 0.5 : terms.komi
    const { start, size } = terms
    this.setup = {
      size,
      black: start?.black ?? handicapPoints(size, this.handicap),
      white: start?.white ?? [],
    }
    this.log = saved ? saved.log.map((move) => ({ ...move })) : []
    this.help = saved ? { ...saved.help } : freshHelp(terms)
    if (saved && !saved.help) this.help = null
    this.board = this.at(this.log.length)
    this.turn = this.log.length ? otherColor(this.log.at(-1)!.c) : this.opener()
    this.chance = this.log.findLast((move) => move.w != null)?.w ?? 0.5
  }

  /** Фора 1: чёрные ходят первыми, камней на доске нет. */
  private opener(): Color {
    if (this.terms.start) return this.terms.start.turn
    return this.handicap > 1 ? 'W' : 'B'
  }

  /** Доска после стольких ходов. */
  at(count: number): Board {
    return replay(
      this.setup,
      this.log.slice(0, count).map(({ c, p }) => ({ color: c, point: p })),
    )
  }
  get lastPoint(): Point | null {
    return this.log.at(-1)?.p ?? null
  }
  add(color: Color, point: Point | null): void {
    this.log.push({ c: color, p: point })
  }
  pass(color: Color): void {
    this.board.play({ color, point: null })
    this.add(color, null)
    this.turn = otherColor(color)
  }
  /** Место в записи после стольких ходов. line: запись, по которой ходят. */
  goTo(count: number, line: readonly OpenMove[] = this.log): void {
    const kept = line.slice(0, count)
    this.log.splice(0, this.log.length, ...kept)
    this.board = this.at(count)
    this.turn = kept.length ? otherColor(kept.at(-1)!.c) : this.opener()
    this.chance = kept.findLast((move) => move.w != null)?.w ?? 0.5
  }
  /** Назад до своего последнего хода включительно. Очередь снова за человеком. */
  takeBack(): void {
    while (this.log.length && this.log.pop()!.c !== this.me);
    this.board = this.at(this.log.length)
  }
  canTakeBack(): boolean {
    return this.log.some((move) => move.c === this.me)
  }

  save(): void {
    const { terms, handicap, log, help } = this
    if (terms.simulated) return
    saveOpenGame(terms.seat, {
      D: { ...terms.stored },
      ho: handicap,
      log: log.map((move) => ({ ...move })),
      help,
    })
  }
}

function agreedHandicap({ id, start, first, free, handicap }: Terms): number {
  if (start || first) return 0
  return free ? handicap : duelRecord(getSaved(), id).h || 0
}
function freshHelp({ boss, first }: Terms): Help | null {
  if (boss) return null
  const help = { tea: FULL_HELP, sand: FULL_HELP }
  return first ? help : { ...help, fan: FULL_HELP }
}
