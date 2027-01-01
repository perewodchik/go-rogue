// Партия на Fox за столом. Свой камень ложится сразу, а если Fox его не принял, снимается.
import { type Color, otherColor, type Point } from '@tropa/go'
import { i18n } from '@tropa/i18n'
import type { FoxAction, FoxGame, FoxPlea } from '@tropa/protocol'
import { createStore } from 'zustand'
import { knock } from '../../../model/index.ts'
import { errorText } from '../../../platform/index.ts'
import { boardOf, type Desk, gameTeller, MoveFollower, type TableController } from '../../../table/index.ts'
import { act, hold, useFox } from '../core/session.ts'
import { isMyTurn } from './status.ts'
import type { TableState } from './table-state.ts'

const FLASH = 5000
/** Столько ждём первого ответа, прежде чем сказать, что партии нет. */
const PATIENCE = 6000

export class FoxTable {
  readonly state = createStore<TableState>(() => ({
    game: null,
    flaw: null,
    isLoading: true,
    isSending: false,
    isResigning: false,
    flash: '',
  }))
  private readonly desk: Desk
  private readonly board: MoveFollower<FoxGame>
  private readonly told
  private asking = new AbortController()
  /** Свой камень уже на доске, а Fox его ещё не вернул: столько ходов было до него. */
  private laid: number | null = null
  private flashTimer?: ReturnType<typeof setTimeout>

  constructor(desk: Desk) {
    this.desk = desk
    this.told = gameTeller(desk.signal)
    this.board = new MoveFollower(desk.table, (game) => decorate(desk.table, game))
    const release = hold()
    const forget = useFox.subscribe(() => this.take())
    const patience = setTimeout(() => this.state.setState({ isLoading: false }), PATIENCE)
    desk.signal.addEventListener('abort', () => {
      forget()
      release()
      clearTimeout(patience)
      clearTimeout(this.flashTimer)
    })
    this.take()
  }

  private take(): void {
    const { view } = useFox.getState()
    if (!view || this.desk.signal.aborted) return
    const { game: was } = this.state.getState()
    const { game, flaw } = view
    this.state.setState({ isLoading: false, flaw })
    // Вышли из Fox посреди партии: доска остаётся, а лист скажет, что случилось.
    if (!game) return void (view.status === 'off' && this.state.setState({ game: null }))
    if (was && JSON.stringify(was) === JSON.stringify(game)) return
    this.state.setState({ game })
    this.note(game)
    if (was?.id === game.id) this.tell(was, game)
    const isRefused = was?.busy === 'move' && !game.busy
    const isWaiting = was?.id === game.id && game.phase === 'play' && game.moves.length === this.laid
    if (!isWaiting || isRefused) this.showGame(game)
    this.askMove()
  }
  private showGame(game: FoxGame): void {
    this.laid = null
    this.board.follow(game)
  }
  private note({ me, phase, n: size, komi, handicap, moves, players }: FoxGame): void {
    const who = players[otherColor(me)].name
    const line = moves.map(({ c, p }) => ({ color: c, point: p }))
    this.told({ kind: 'fox', who, size, me, komi, handicap, moves: line, isOver: phase === 'end' })
  }
  private tell(was: FoxGame, game: FoxGame): void {
    const { t } = i18n.now
    const isNewMove = game.moves.length > was.moves.length
    // Новое важнее того, что ещё написано.
    if (isNewMove || game.count?.stage !== was.count?.stage || (game.plea && !was.plea)) this.say('')
    if (isNewMove) this.state.setState({ isResigning: false })
    if (game.phase === 'end') {
      const isWon = was.phase !== 'end' && game.result?.winner === game.me
      if (isWon) void this.board.settled().then(() => !this.desk.signal.aborted && this.desk.cheer())
      return
    }
    // Ответ пришёл, а на доске ничего не изменилось: Fox отказал.
    if (was.busy && !game.busy && !isNewMove) {
      if (was.busy === 'move' || was.busy === 'pass') this.say(t('Fox не принял ход. Сходите ещё раз.'))
      if (was.busy === 'count' && !game.count) this.say(t('Fox пока не готов считать: рано.'))
      if (was.busy === 'ask' && !game.ask) this.say(t('Fox не передал просьбу сопернику.'))
      if (was.busy === 'reply' && game.plea) this.say(t('Fox не принял ответ. Ответьте ещё раз.'))
    }
    // Просьбы больше нет, а ход на месте: соперник отказался или пошёл дальше.
    if (was.ask && !game.ask && game.moves.length >= was.moves.length)
      this.say(
        was.ask === 'undo' ? t('Соперник не согласился вернуть ход.') : t('Соперник не согласился на ничью.'),
      )
    if (game.plea && !was.plea) knock(0.3)
    const wasAsked = was.count?.stage === 'asked' || was.count?.stage === 'agreed'
    if (wasAsked && !game.count) this.say(t('Соперник хочет играть дальше.'))
    if (game.count && !was.count && game.count.stage !== 'asked') knock(0.3)
  }
  private say(flash: string): void {
    clearTimeout(this.flashTimer)
    this.state.setState({ flash })
    if (flash) this.flashTimer = setTimeout(() => this.state.setState({ flash: '' }), FLASH)
  }

  // Ход на доске

  private askMove(): void {
    this.asking.abort()
    this.asking = new AbortController()
    const { game, isSending } = this.state.getState()
    if (!game || isSending || !isMyTurn(game) || this.desk.signal.aborted) return
    this.desk.table.askMove(game.me, this.asking.signal).then(
      (point) => this.move(point, game.me),
      () => {},
    )
  }
  private move(point: Point, color: Color): void {
    const { t } = i18n.now
    const game = this.state.getState().game!
    const why = boardOf(game).refusal(color, point)
    if (!why) {
      this.laid = game.moves.length
      this.board.lay(point, color)
      return void this.send({ type: 'move', k: game.moves.length, p: point })
    }
    if (why !== 'taken') {
      knock(0.2)
      this.say(
        why === 'ko'
          ? t('Это ко: сразу брать обратно нельзя. Сходите в другое место.')
          : t('Сюда нельзя: у камня не будет дыханий.'),
      )
    }
    this.askMove()
  }

  // Действия

  private async send(action: FoxAction): Promise<void> {
    if (this.state.getState().isSending) return
    this.say('')
    this.state.setState({ isSending: true, isResigning: false })
    this.asking.abort()
    const flaw = await act(action).then(
      () => '',
      (error: unknown) => errorText(error),
    )
    if (this.desk.signal.aborted) return
    this.state.setState({ isSending: false })
    if (flaw) {
      this.say(flaw)
      if (this.laid !== null) this.showGame(this.state.getState().game!)
    }
    this.askMove()
  }
  private get seen(): number {
    return this.state.getState().game!.moves.length
  }
  pass(): void {
    void this.send({ type: 'pass', k: this.seen })
  }
  askCount(): void {
    void this.send({ type: 'count', k: this.seen })
  }
  answer(yes: boolean): void {
    void this.send({ type: 'answer', yes })
  }
  ask(about: FoxPlea): void {
    void this.send({ type: about, k: this.seen })
  }
  /** Ответ на просьбу соперника. */
  reply(yes: boolean): void {
    void this.send({ type: 'reply', yes })
  }
  askResign(isResigning: boolean): void {
    this.say('')
    this.state.setState({ isResigning })
  }
  resign(): void {
    void this.send({ type: 'resign' })
  }
}

/** Последний ход, а при подсчёте земля по карте Fox и крестики на мёртвых камнях. */
function decorate(table: TableController, { me, moves, count }: FoxGame): void {
  table.seats(me)
  const last = moves.at(-1)?.p
  if (!count?.land) {
    table.territory(null)
    return table.marks(last ? [{ point: last, kind: 'last' }] : [])
  }
  const { B, W } = count.land
  const land = (points: Point[], color: Color) => points.filter((point) => table.at(point) !== color)
  const territory = { B: land(B, 'B'), W: land(W, 'W') }
  table.territory(territory)
  const dead = [...territory.B, ...territory.W].filter((point) => table.at(point))
  table.marks(dead.map((point) => ({ point, kind: 'cross' })))
}
