// Партия в руках разработчика: ходить за любого, отступать, заканчивать как нужно.
// Обычная партия обо всём этом не знает: пока ничего не меняли, ходы идут своим порядком.
import { DEEP } from '@tropa/engine'
import { type Color, otherColor, type Point } from '@tropa/go'
import type { OpenMove } from '../../model/index.ts'
import type { MatchFacts, MatchInsight } from '../../table/index.ts'
import { decide } from './decide.ts'
import { FULL_HELP } from './game.ts'
import type { Match } from './match.ts'

export function insightOf(match: Match): MatchInsight {
  const { game } = match
  /** Самая длинная запись: по ней можно уйти вперёд, если отступили назад. */
  let line: OpenMove[] = []
  const lineNow = (): OpenMove[] => {
    const isPart = game.log.every((move, i) => move.c === line[i]?.c && move.p === line[i]?.p)
    if (!isPart || game.log.length === line.length) line = [...game.log]
    return line
  }
  return {
    get decisions() {
      return match.decisions
    },
    get options() {
      return match.options
    },
    read: () => factsOf(match, lineNow()),
    set(options) {
      match.options = { ...match.options, ...options }
      match.interrupt(() => {})
    },
    goTo(count) {
      const from = lineNow()
      match.interrupt(() => {
        game.goTo(count, from)
        match.decisions = match.decisions.filter(({ move }) => move <= count)
        settleDown(match)
      })
    },
    play: (point) =>
      match.interrupt(() => {
        play(match, game.turn, point)
        settleDown(match)
      }),
    approve: () => match.waiting?.go(),
    finish: (how) =>
      match.interrupt(() => {
        if (how === 'count') game.board.grid.passes = 2
        else match.ending = how === 'win' ? 'resign' : 'flag'
      }),
    refill: () =>
      match.interrupt(() => {
        for (const kind of Object.keys(game.help ?? {})) Object.assign(game.help!, { [kind]: FULL_HELP })
      }),
  }
}

function factsOf(match: Match, line: OpenMove[]): MatchFacts {
  const { game, style, rival, isOver, waiting } = match
  const { me, turn, board, komi, handicap, log, help } = game
  return {
    rival,
    style,
    me,
    turn,
    board,
    komi,
    handicap,
    at: log.length,
    length: line.length,
    chances: line.map(({ w }) => w ?? null),
    help,
    isOver,
    waiting: waiting?.decision ?? null,
  }
}

/** После вмешательства старые слова и вопросы уже ни к чему. */
function settleDown(match: Match): void {
  match.say = match.tip = ''
  match.resigning = false
  match.showBoard()
  match.game.save()
}

/** Ход без движения камня. Запрещённый не делаем. */
function play(match: Match, color: Color, point: Point | null): void {
  const { game } = match
  if (!point) return game.pass(color)
  const played = game.board.play({ color, point })
  if (!played.ok) return
  game.add(color, point)
  game.turn = otherColor(color)
  if (played.captured.length && game.terms.first) match.ending = 'first'
}

/** За человека ходит движок. */
export async function selfTurn(match: Match): Promise<void> {
  const { game, options, style } = match
  match.draw(true)
  const { doubt: _, ...decision } = await decide(match, game.me, options.me === 'deep' ? DEEP : style)
  match.decisions.push(decision)
  if (decision.point) return stand(match, game.me, decision.point)
  game.pass(game.me)
  settleDown(match)
}

/** За соперника ставят камни руками. */
export async function handTurn(match: Match): Promise<void> {
  const { game, table } = match
  match.draw(true)
  const point = await table.askMove(game.rival, match.signal)
  if (!game.board.refusal(game.rival, point)) await stand(match, game.rival, point)
}

async function stand(match: Match, color: Color, point: Point): Promise<void> {
  const { game, table } = match
  table.marks([])
  const captured = await match.put(point, color)
  if (captured > 0 && game.terms.first) match.ending = 'first'
  else game.turn = otherColor(color)
}
