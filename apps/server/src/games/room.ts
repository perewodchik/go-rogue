// Кто сейчас смотрит на партию. Каждое событие потока это партия целиком: после обрыва догонять нечего.
import type { ServerResponse } from 'node:http'
import type { Color } from '@tropa/go'
import type { PlayerKey } from '../accounts/player.ts'
import { need } from '../fault.ts'
import { openStream, tell } from '../http/stream.ts'
import type { GameState } from './state.ts'
import { isHost, type Presence, sideOf, viewGame } from './view.ts'

/** Столько ждём, прежде чем сказать «вышел»: страница могла просто перезагрузиться. */
const AWAY = 5000
const MAX_EYES = 200

interface Eye {
  res: ServerResponse
  keys: PlayerKey[]
  /** Один человек с двумя вкладками это один зритель. */
  watcher: string
  side: Color | null
  host: boolean
}

/** Кто смотрит партию: игроки, хозяин и зрители. */
export interface Company {
  B: boolean
  W: boolean
  host: boolean
  watchers: string[]
}
/** То же глазами того, кто показывает партию. */
export const asPresence = (company: Company): Presence => ({
  isHere: (color) => company[color],
  hostIsHere: company.host,
  watchers: new Set(company.watchers).size,
})

interface RoomEvents {
  /** Кто-то вышел: остальным пора показать партию заново. */
  left(): void
  /** Никого не осталось. */
  empty(): void
}

export class Room implements Presence {
  private readonly eyes = new Set<Eye>()
  private readonly here = { B: false, W: false }
  private readonly leaving: Partial<Record<Color, NodeJS.Timeout>> = {}
  private readonly events: RoomEvents
  /** Кто смотрит эту же партию через другую копию сервера. */
  private readonly far: () => Company | undefined

  constructor(events: RoomEvents, far: () => Company | undefined) {
    this.events = events
    this.far = far
  }

  isHere(color: Color): boolean {
    return this.here[color] || (this.far()?.[color] ?? false)
  }
  get hostIsHere(): boolean {
    return this.near.host || (this.far()?.host ?? false)
  }
  /** Сколько человек смотрят со стороны. */
  get watchers(): number {
    return new Set([...this.near.watchers, ...(this.far()?.watchers ?? [])]).size
  }
  /** Кто смотрит именно здесь. */
  get near(): Company {
    const eyes = [...this.eyes]
    const aside = eyes.filter((eye) => !eye.side && !eye.host)
    return { ...this.here, host: eyes.some((eye) => eye.host), watchers: aside.map((eye) => eye.watcher) }
  }

  enter(game: GameState, keys: PlayerKey[], watcher: string, res: ServerResponse): void {
    need(this.eyes.size < MAX_EYES, 'slow', 429)
    const eye: Eye = { res, keys, watcher, side: sideOf(game, keys), host: isHost(game, keys) }
    openStream(res, () => {
      this.eyes.delete(eye)
      if (eye.side) this.notePresence()
      else this.events.left()
      this.checkEmpty()
    })
    this.eyes.add(eye)
    this.notePresence()
    this.tell(game)
  }

  /** Рассылает партию всем, каждому его глазами. */
  tell(game: GameState): void {
    for (const eye of this.eyes) {
      eye.side = sideOf(game, eye.keys)
      eye.host = isHost(game, eye.keys)
      tell(eye.res, viewGame(game, eye.keys, this))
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
