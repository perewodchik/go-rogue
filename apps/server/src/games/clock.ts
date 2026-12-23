// Часы с добавкой за ход. Идут после первых двух ходов, чтобы оба успели сесть за доску.
import { type Color, otherColor } from '@tropa/go'
import { CLOCKS, finishGame, type GameState, turnOf } from './state.ts'

/** Столько миллисекунд прощаем дороге: ход, отправленный вовремя, не проигрывает. */
const LATE = 600

/** Сколько ещё может думать тот, чей ход. */
export function timeLeft(game: GameState, now: number): number {
  if (!game.run || !game.left) return Infinity
  return game.left[game.run] - (now - game.since) + LATE
}

/** Время вышло: партия закончена. */
export function checkClock(game: GameState, now: number): boolean {
  if (game.phase !== 'play' || !game.run || !game.left || timeLeft(game, now) >= 0) return false
  const loser = game.run
  game.left[loser] = 0
  finishGame(game, { winner: otherColor(loser), by: 'time' }, now)
  return true
}

/** Часы переходят к тому, чей ход. moved: кто сходил, ему положена добавка. */
export function switchClock(game: GameState, now: number, moved?: Color): void {
  if (!game.left) return
  if (game.run) {
    const spent = Math.max(0, game.left[game.run] - (now - game.since))
    game.left[game.run] = spent + (moved === game.run ? CLOCKS[game.clock]!.inc : 0)
  }
  game.run = game.phase === 'play' && game.moves.length > 1 ? turnOf(game) : null
  game.since = now
}

/** Сервер перезапускали: это время никому не засчитываем. */
export function wakeClock(game: GameState, now: number): void {
  if (game.run) game.since = now
}
/** Сервер останавливается: запоминаем, сколько осталось. */
export function restClock(game: GameState, now: number): void {
  if (!game.run || !game.left) return
  game.left[game.run] = Math.max(1000, game.left[game.run] - (now - game.since))
  game.since = now
}
