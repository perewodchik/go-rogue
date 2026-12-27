// Партия по ссылке глазами одного человека. Правила и часы ведёт сервер: он присылает партию целиком,
// а мы отправляем действия и показываем, что изменилось.
import { type Color, otherColor, type Point } from '@tropa/go'
import { i18n } from '@tropa/i18n'
import type { GameAction, GameErrorBody, GameView, Introduction } from '@tropa/protocol'
import { createStore } from 'zustand'
import { knock, rememberGame, seatName } from '../../../model/index.ts'
import { errorText, listen, request, ServerError } from '../../../platform/index.ts'
import { boardOf, type Desk, gameTeller, type MoveFollower } from '../../../table/index.ts'
import { followGame } from './BoardFollower.ts'
import { newsOf } from './news.ts'
import type { SessionState } from './session-state.ts'
import { isMyTurn } from './status.ts'

type ActionType = Exclude<GameAction['type'], 'say'>

const LONG = 5000
/** Короткий обрыв не показываем. */
const LOST_AFTER = 1500

export class FriendSession {
  readonly id: string
  readonly state
  private readonly desk: Desk
  private readonly board: MoveFollower<GameView>
  private readonly told
  private asking = new AbortController()
  /** О чём доску уже спросили. */
  private asked = ''
  private closeStream: (() => void) | null = null
  private flashTimer?: ReturnType<typeof setTimeout>
  private lostTimer?: ReturnType<typeof setTimeout>

  constructor(desk: Desk, game: GameView) {
    this.id = game.id
    this.desk = desk
    this.board = followGame(desk.table)
    this.told = gameTeller(desk.signal)
    this.state = createStore<SessionState>(() => ({
      game,
      isBusy: false,
      isResigning: false,
      flash: '',
      isLinked: true,
      drift: driftOf(game),
    }))
    desk.signal.addEventListener('abort', () => this.stop())
    this.show(game)
    if (game.result?.by !== 'cancel') this.connect()
  }
  get game(): GameView {
    return this.state.getState().game
  }

  // Связь

  private connect(): void {
    this.closeStream = listen<GameView>('GET /api/games/:id/events', this.id, this.take, (isAlive) => {
      clearTimeout(this.lostTimer)
      if (isAlive) return this.state.setState({ isLinked: true })
      this.lostTimer = setTimeout(() => {
        this.say('')
        this.state.setState({ isLinked: false })
      }, LOST_AFTER)
    })
  }
  private disconnect(): void {
    this.closeStream?.()
    this.closeStream = null
  }
  private stop(): void {
    this.disconnect()
    clearTimeout(this.flashTimer)
    clearTimeout(this.lostTimer)
  }

  // Партия пришла: из потока или в ответ на действие

  private readonly take = (game: GameView): void => {
    const was = this.game
    if (this.desk.signal.aborted || game.v <= was.v) return
    this.state.setState({ game, drift: driftOf(game) ?? this.state.getState().drift })
    this.tell(was, game)
    this.show(game)
    const isOver = game.phase === 'end' && was.phase !== 'end'
    if (isOver && game.you && game.result?.winner === game.you)
      void this.board.settled().then(() => !this.desk.signal.aborted && this.desk.cheer())
    if (game.result?.by === 'cancel') this.disconnect()
  }
  private show(game: GameView): void {
    this.note(game)
    if (game.phase === 'end') rememberGame(game)
    this.board.follow(game)
    this.askMove()
  }
  private note({ you: me, phase, n: size, komi, handicap, moves, players }: GameView): void {
    if (!me || phase === 'wait') return
    const who = seatName(players[otherColor(me)])
    const line = moves.map(({ c, p }) => ({ color: c, point: p }))
    this.told({ kind: 'friend', who, size, me, komi, handicap, moves: line, isOver: phase === 'end' })
  }
  private tell(was: GameView, game: GameView): void {
    if (was.phase === 'wait' && game.phase === 'play') knock()
    if (game.moves.length > was.moves.length) this.state.setState({ isResigning: false })
    const news = newsOf(was, game)
    if (news !== undefined) this.say(news?.text ?? '', news?.ms)
    if (game.talk.length > was.talk.length && game.talk.at(-1)!.c !== game.you) knock(0.3)
  }
  private say(flash: string, ms = LONG): void {
    clearTimeout(this.flashTimer)
    this.state.setState({ flash })
    if (flash) this.flashTimer = setTimeout(() => this.state.setState({ flash: '' }), ms)
  }

  // Ход на доске

  private askMove(): void {
    const { game, isBusy } = this.state.getState()
    const isCounting = game.phase === 'score'
    const canAct = !isBusy && !!game.you && (isCounting || isMyTurn(game))
    const question = canAct ? `${game.phase} ${game.moves.length}` : ''
    // Пришла реплика, а не ход: прицел на доске остаётся на месте.
    if (question && question === this.asked && !this.asking.signal.aborted) return
    this.asking.abort()
    this.asking = new AbortController()
    this.asked = question
    if (!canAct || this.desk.signal.aborted) return
    this.desk.table.askMove(isCounting ? null : game.you, this.asking.signal).then(
      (point) => {
        this.asked = ''
        if (isCounting) this.toggleDead(point)
        else this.move(point, game.you!)
      },
      () => {},
    )
  }
  private toggleDead(point: Point): void {
    if (!this.desk.table.at(point)) return this.askMove()
    knock(0.4)
    void this.act('dead', point)
  }
  /** Камень ложится сразу. Если сервер не согласится, доска вернётся. */
  private move(point: Point, color: Color): void {
    const { t } = i18n.now
    const why = boardOf(this.game).refusal(color, point)
    if (!why) {
      this.board.lay(point, color)
      return void this.act('move', point)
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

  askResign(isResigning: boolean): void {
    this.say('')
    this.state.setState({ isResigning })
  }
  /** Отвечает, получилось ли. */
  async act(type: ActionType, point?: Point): Promise<boolean> {
    if (this.state.getState().isBusy) return false
    this.say('')
    this.state.setState({ isBusy: true, isResigning: false })
    this.asking.abort()
    const { moves, marks } = this.game
    const action = { type, k: moves.length, marks, ...(point && { p: point }) } as GameAction
    const flaw = await this.send(action).then(
      () => null,
      (error: unknown) => error,
    )
    if (this.desk.signal.aborted) return false
    this.state.setState({ isBusy: false })
    if (flaw) await this.recover(flaw)
    else this.askMove()
    return !flaw
  }
  private async send(action: GameAction): Promise<void> {
    const { game } = await request('POST /api/games/:id/do', action, { id: this.id })
    if (this.desk.signal.aborted) return
    this.state.setState({ isBusy: false })
    this.take(game)
  }
  /** Сервер отказал: на доске должно быть то, что помнит он. */
  private async recover(flaw: unknown): Promise<void> {
    this.board.distrust()
    const fresh = gameIn(flaw) ?? (await this.ask())
    if (this.desk.signal.aborted) return
    if (fresh) this.take(fresh)
    this.board.follow(this.game)
    this.askMove()
    this.say(errorText(flaw))
  }
  private ask(): Promise<GameView | null> {
    return request('GET /api/games/:id', undefined, { id: this.id }).then(
      ({ game }) => game,
      () => null,
    )
  }
  /** Реплика. false: не ушла, пусть останется в поле. */
  async talk(text: string): Promise<boolean> {
    try {
      const { game } = await request('POST /api/games/:id/do', { type: 'say', t: text }, { id: this.id })
      this.take(game)
      return true
    } catch (error) {
      this.say(errorText(error))
      return false
    }
  }

  /** Садится за доску. Возвращает, что не так, или пустую строку. */
  async join(who: Introduction): Promise<string> {
    // Поток открыт ещё до знакомства с сервером. После посадки нужен новый, уже от своего имени.
    this.disconnect()
    try {
      const { game } = await request('POST /api/games/:id/join', who, { id: this.id })
      this.take(game)
      return ''
    } catch (error) {
      const fresh = gameIn(error)
      if (fresh) this.take(fresh)
      return errorText(error)
    } finally {
      if (!this.desk.signal.aborted) this.connect()
    }
  }
}

const driftOf = ({ clock }: GameView): number => (clock ? clock.now - Date.now() : 0)
const gameIn = (error: unknown): GameView | undefined =>
  error instanceof ServerError ? (error.body as Partial<GameErrorBody>).game : undefined
