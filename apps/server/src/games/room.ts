// Кто сейчас смотрит на партию. Каждое событие потока это партия целиком: после обрыва догонять нечего.
import type { ServerResponse } from 'node:http'
import type { Color } from '@tropa/go'
import type { PlayerKey } from '../accounts/player.ts'
import { need } from '../fault.ts'
import type { GameState } from './state.ts'
import { isHost, type Presence, sideOf, viewGame } from './view.ts'

/** Столько ждём, прежде чем сказать «вышел»: страница могла просто перезагрузиться. */
const AWAY = 5000
const HEARTBEAT = 20e3
const MAX_EYES = 200
/** Кто не читает поток, того отключаем. */
const MAX_UNREAD = 1 << 20

interface Eye {
  res: ServerResponse
  keys: PlayerKey[]
  /** Один человек с двумя вкладками это один зритель. */
  watcher: string
  side: Color | null
  host: boolean
}

interface RoomEvents {
  /** Игрок вышел. */
  left(): void
  /** Никого не осталось. */
  empty(): void
}

export class Room implements Presence {
  private readonly eyes = new Set<Eye>()
  private readonly here = { B: false, W: false }
  private readonly leaving: Partial<Record<Color, NodeJS.Timeout>> = {}
  private readonly events: RoomEvents

  constructor(events: RoomEvents) {
    this.events = events
  }

  isHere(color: Color): boolean {
    return this.here[color]
  }
  get hostIsHere(): boolean {
    return [...this.eyes].some((eye) => eye.host)
  }
  /** Сколько человек смотрят со стороны. */
  get watchers(): number {
    const aside = [...this.eyes].filter((eye) => !eye.side && !eye.host)
    return new Set(aside.map((eye) => eye.watcher)).size
  }

  enter(game: GameState, keys: PlayerKey[], watcher: string, res: ServerResponse): void {
    need(this.eyes.size < MAX_EYES, 'slow', 429)
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Accel-Buffering': 'no',
    })
    res.write('retry: 1500\n\n')
    const eye: Eye = { res, keys, watcher, side: sideOf(game, keys), host: isHost(game, keys) }
    this.eyes.add(eye)
    this.notePresence()
    this.tell(game)
    const beat = setInterval(() => res.write(': \n\n'), HEARTBEAT).unref()
    res.on('close', () => {
      clearInterval(beat)
      this.eyes.delete(eye)
      if (eye.side) this.notePresence()
      else this.tell(game)
      this.checkEmpty()
    })
  }

  /** Рассылает партию всем, каждому его глазами. */
  tell(game: GameState): void {
    for (const eye of this.eyes) {
      eye.side = sideOf(game, eye.keys)
      eye.host = isHost(game, eye.keys)
      if (eye.res.writableLength > MAX_UNREAD) eye.res.destroy()
      else eye.res.write(`data: ${JSON.stringify(viewGame(game, eye.keys, this))}\n\n`)
    }
  }

  notePresence(): void {
    for (const color of ['B', 'W'] as const) {
      if ([...this.eyes].some((eye) => eye.side === color)) {
        clearTimeout(this.leaving[color])
        delete this.leaving[color]
        this.here[color] = true
      } else if (this.here[color] && !this.leaving[color]) {
        this.leaving[color] = setTimeout(() => {
          delete this.leaving[color]
          this.here[color] = false
          this.events.left()
          this.checkEmpty()
        }, AWAY).unref()
      }
    }
  }

  /** Гость завёл аккаунт: его открытые вкладки остаются за ним. */
  adopt(from: PlayerKey, to: PlayerKey): void {
    for (const eye of this.eyes) if (eye.keys.includes(from)) eye.keys = [...eye.keys, to]
  }

  close(): void {
    for (const { res } of this.eyes) res.end()
  }

  private checkEmpty(): void {
    if (!this.eyes.size && !this.leaving.B && !this.leaving.W) this.events.empty()
  }
}
