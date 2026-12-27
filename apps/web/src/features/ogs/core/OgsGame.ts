// Одна партия на OGS: состояние по сообщениям сервера и действия. Доску не рисует.
import type { Board, Color, Move, Point } from '@tropa/go'
import { i18n } from '@tropa/i18n'
import { api } from './api.ts'
import { hold, isOnline, on, onOnline, send } from './link.ts'
import { boardAfter, colorAt, setupOf, toMove, toPoints } from './position.ts'
import { enterGame, watchGame } from './rooms.ts'
import { useOgs } from './session.ts'
import type { GameData, OgsClock, OgsLine, OgsPhase, RawMove, UndoRequest } from './types.ts'

export interface GameEvents {
  /** Партию прислали целиком. */
  onData?(): void
  onMove?(move: Move): void
  onPhase?(): void
  onRemoved?(): void
  onUndo?(): void
  onClock?(): void
  /** Переписка игроков целиком. */
  onTalk?(talk: readonly OgsLine['line'][]): void
  onError?(text: string): void
}
/** Партия на этот миг. Каждый раз новая. */
export interface GameShot {
  data: GameData
  moves: readonly Move[]
  phase: OgsPhase
  /** Отмеченные мёртвыми. */
  removed: readonly Point[]
  clock: OgsClock | null
  undo: UndoRequest | null
  me: Color | null
  turn: Color
}
const SLOW = 12_000

export class OgsGame {
  readonly id: number
  private data: GameData | null = null
  private moves: Move[] = []
  private phase: OgsPhase = 'play'
  private removed = ''
  private clock: OgsClock | null = null
  private undo: UndoRequest | null = null
  /** Переписку присылают заново при каждом входе, поэтому по номерам. */
  private readonly talk = new Map<string, OgsLine['line']>()
  private readonly events: GameEvents
  private readonly offs: (() => void)[]
  private readonly slow: ReturnType<typeof setTimeout>

  constructor(id: number, events: GameEvents) {
    this.id = id
    this.events = events
    this.offs = [hold(), watchGame(id), onOnline(this.reload), ...this.listen(), ...this.listenCount()]
    if (isOnline()) this.reload()
    this.slow = setTimeout(() => {
      if (!this.data) events.onError?.(i18n.now.t('Партия не открывается. Возможно, её закрыли.'))
    }, SLOW)
  }

  get shot(): GameShot | null {
    const { data, moves, phase, clock, undo } = this
    if (!data) return null
    const { black, white } = data.players
    const id = useOgs.getState().user?.id
    const me = !id ? null : black.id === id ? 'B' : white.id === id ? 'W' : null
    const turn = colorAt(data, moves.length)
    return { data, moves: [...moves], phase, removed: toPoints(this.removed), clock, undo, me, turn }
  }
  /** Доска после последнего хода. */
  board(): Board {
    return boardAfter(setupOf(this.data!), this.moves)
  }

  // Что говорит сервер

  private on<T>(name: string, listener: (data: T) => void): () => void {
    return on(`game/${this.id}/${name}`, listener)
  }
  private listen(): (() => void)[] {
    const { events } = this
    return [
      this.on<GameData>('gamedata', (data) => {
        clearTimeout(this.slow)
        this.data = data
        this.moves = (data.moves ?? []).map((raw, i) => toMove(data, i, raw))
        this.phase = data.phase
        this.removed = data.removed ?? ''
        this.clock = data.clock ?? this.clock
        this.undo = null
        events.onData?.()
      }),
      this.on<{ move: RawMove; move_number: number }>('move', ({ move: raw, move_number: number }) => {
        if (!this.data) return
        // Что-то пропустили: просим партию заново.
        if (number !== this.moves.length + 1) return this.reload()
        const move = toMove(this.data, this.moves.length, raw)
        this.moves.push(move)
        this.undo = null
        events.onMove?.(move)
      }),
      this.on<OgsClock>('clock', (clock) => {
        this.clock = clock
        events.onClock?.()
      }),
      this.on<number | UndoRequest>('undo_requested', (undo) => {
        this.undo = typeof undo === 'object' ? undo : { move_number: undo }
        events.onUndo?.()
      }),
      this.on('undo_canceled', () => this.forgetUndo()),
      // После отмены позицию присылают целиком.
      this.on('undo_accepted', () => {
        this.undo = null
        this.reload()
      }),
      this.on<OgsLine>('chat', (said) => this.hear(said)),
      this.on('error', (text) => events.onError?.(String(text))),
    ]
  }
  /** Зрителей не слушаем: они могут подсказать. */
  private hear({ channel, line }: OgsLine): void {
    if (channel !== 'main' || typeof line?.body !== 'string') return
    this.talk.set(line.chat_id, line)
    this.events.onTalk?.([...this.talk.values()])
  }
  private listenCount(): (() => void)[] {
    const { events } = this
    return [
      this.on<OgsPhase>('phase', (phase) => {
        if (phase === this.phase) return
        this.phase = phase
        if (phase === 'play') this.removed = ''
        events.onPhase?.()
        if (phase === 'finished' && !this.data?.outcome) void this.askOutcome()
      }),
      this.on<{ all_removed?: string }>('removed_stones', ({ all_removed: removed }) => {
        if (typeof removed !== 'string') return
        this.removed = removed
        events.onRemoved?.()
      }),
      this.on<{ stones?: string; phase?: OgsPhase } & Pick<GameData, 'outcome' | 'winner'>>(
        'removed_stones_accepted',
        ({ stones, phase, outcome, winner }) => {
          this.removed = stones ?? this.removed
          if (phase !== 'finished') return events.onRemoved?.()
          if (this.data) this.data = { ...this.data, outcome, winner }
          this.phase = phase
          events.onPhase?.()
        },
      ),
    ]
  }
  /** Итог приходит не всегда. Тогда спрашиваем о нём отдельно. */
  private async askOutcome(): Promise<void> {
    const over = await api<{ outcome?: string; black_lost?: boolean }>(`games/${this.id}/`).catch(() => null)
    if (!this.data || !over?.outcome) return
    const { black, white } = this.data.players
    this.data = { ...this.data, outcome: over.outcome, winner: over.black_lost ? white.id : black.id }
    this.events.onPhase?.()
  }

  // Что говорим мы

  private send(command: string, more: object = {}): boolean {
    return send(`game/${command}`, { game_id: this.id, ...more })
  }
  /** Просит партию заново. */
  readonly reload = (): void => enterGame(this.id)
  /** null: пас. Возвращает, ушло ли. */
  play(point: Point | null): boolean {
    return this.send('move', { move: point ?? '..' })
  }
  say(text: string): boolean {
    return this.send('chat', { type: 'main', body: text, move_number: this.moves.length })
  }
  resign(): void {
    this.send('resign')
  }
  cancel(): void {
    this.send('cancel')
  }
  askUndo(): void {
    this.send('undo/request', { move_number: this.moves.length })
  }
  giveUndo(): void {
    this.send('undo/accept', { move_number: this.undo?.move_number ?? this.moves.length })
  }
  /** Просьбу не отклоняют, а просто играют дальше. */
  forgetUndo(): void {
    this.undo = null
    this.events.onUndo?.()
  }
  mark(stones: readonly Point[], removed: boolean): void {
    this.send('removed_stones/set', { removed, stones: stones.join('') })
  }
  agree(): void {
    this.send('removed_stones/accept', { stones: this.removed, strict_seki_mode: false })
  }
  resume(): void {
    this.send('removed_stones/reject')
  }
  close(): void {
    clearTimeout(this.slow)
    for (const off of this.offs) off()
    this.data = null
  }
}
