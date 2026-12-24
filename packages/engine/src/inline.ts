// Движок в том же потоке: проверки, сервер, страница, открытая как файл.
import { sideOf } from '@tropa/go'
import { isCalm, judge, ownershipOf } from './judge.ts'
import { think, type Surroundings } from './search/think.ts'
import type { Engine } from './types.ts'

const pause = (): Promise<void> => new Promise((done) => setTimeout(done))

/** По умолчанию думает порциями по 7 мс, чтобы картинка не останавливалась. */
export function createInlineEngine(options: Partial<Surroundings> = {}): Engine {
  const world: Surroundings = {
    random: Math.random,
    now: () => performance.now(),
    slice: 7,
    breathe: channelPause(),
    ...options,
  }
  const { random } = world
  return {
    async move({ board, color, ...terms }, signal) {
      signal?.throwIfAborted()
      const thought = await think(board.grid, sideOf(color), terms, world, signal)
      return {
        point: board.pointOf(thought.move),
        win: thought.win,
        visits: thought.visits,
        candidates: thought.candidates.map(({ move, visits, win }) => ({
          point: board.pointOf(move)!,
          visits,
          win,
        })),
      }
    },
    async settle(board, toMove, playouts = 400) {
      const judgement = judge(board.grid, sideOf(toMove), playouts, random)
      return { ...judgement, dead: board.names(judgement.dead) }
    },
    async calm(board, playouts = 160) {
      return isCalm(board.grid, playouts, random)
    },
    async ownership(board, toMove, playouts = 300) {
      const owner = ownershipOf(board.grid, sideOf(toMove), playouts, random)
      return Float32Array.from(board.grid.points(), (at) => owner[at]!)
    },
  }
}

/** Канал вместо setTimeout: браузер не растягивает паузы, и соперник думает столько, сколько нужно. */
function channelPause(): () => Promise<void> {
  if (typeof window === 'undefined' && typeof self === 'undefined') return pause
  const { port1, port2 } = new MessageChannel()
  const waiting: (() => void)[] = []
  port1.onmessage = () => waiting.shift()?.()
  return () =>
    new Promise((done) => {
      waiting.push(done)
      port2.postMessage(0)
    })
}
