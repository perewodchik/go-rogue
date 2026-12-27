// Часы с добавкой за ход идут после первых двух ходов, чтобы оба успели сесть за доску.
// Сутки на ход идут сразу. Пока часы стоят, партию тоже ждём не дольше суток: соперник мог уйти насовсем.
import { type Color, otherColor } from '@tropa/go'
import { finishCounted } from './position.ts'
import { CLOCKS, DAY, finishGame, type GameState, turnOf } from './state.ts'

/** Столько миллисекунд прощаем дороге: ход, отправленный вовремя, не проигрывает. */
const LATE = 600

/** Сколько ещё может думать тот, чей ход. */
export function timeLeft(game: GameState, now: number): number {
  if (!game.left || (game.phase !== 'play' && game.phase !== 'score')) return Infinity
  const { run, left, since, started } = game
  return (run ? left[run] - (now - since) : DAY - (now - Math.max(since, started))) + LATE
}
/** То же для списка партий: без запаса на дорогу. */
export function patience(game: GameState, now: number): number | null {
  const left = timeLeft(game, now) - LATE
  return Number.isFinite(left) ? Math.max(0, left) : null
}

/**
 * Время вышло: партия закончена. Не начали: её не было. Не договорились о мёртвых камнях: считаем
 * по отметкам, которые стоят.
 */
export function checkClock(game: GameState, now: number): boolean {
  if (timeLeft(game, now) >= 0) return false
  if (game.phase === 'score') {
    finishCounted(game, now)
    return true
  }
  const loser = game.run
  if (!loser || game.moves.length < 2) {
    finishGame(game, { winner: null, by: 'cancel' }, now)
    return true
  }
  game.left![loser] = 0
  finishGame(game, { winner: otherColor(loser), by: 'time' }, now)
  return true
}

/** Часы переходят к тому, чей ход. moved: кто сходил, ему положена добавка. */
export function switchClock(game: GameState, now: number, moved?: Color): void {
  if (!game.left) return
  const isDaily = game.clock === 'day'
  const { main, inc } = CLOCKS[game.clock]!
  if (game.run) {
    const rest = Math.max(0, game.left[game.run] - (now - game.since))
    const hasMoved = moved === game.run
    game.left[game.run] = isDaily && hasMoved ? main : rest + (hasMoved ? inc : 0)
  }
  game.run = game.phase === 'play' && (isDaily || game.moves.length > 1) ? turnOf(game) : null
  game.since = now
}

/** Сервер перезапускали: это время никому не засчитываем. Сутки идут всегда. */
export function wakeClock(game: GameState, now: number): void {
  if (game.run && game.clock !== 'day') game.since = now
}
/** Сервер останавливается: запоминаем, сколько осталось. */
export function restClock(game: GameState, now: number): void {
  if (!game.run || !game.left || game.clock === 'day') return
  game.left[game.run] = Math.max(1000, game.left[game.run] - (now - game.since))
  game.since = now
}
