// Партия на OGS за столом. Правила, часы и счёт ведёт OGS: ход сделан, только когда сервер его вернул.
// Подсказок и оценки во время партии нет, этого требуют правила OGS.
import { wholeBoard } from '@tropa/board'
import { type Color, type Move, otherColor, type Point } from '@tropa/go'
import { i18n } from '@tropa/i18n'
import { createStore } from 'zustand'
import { knock } from '../../../model/index.ts'
import { type Desk, gameTeller } from '../../../table/index.ts'
import { type GameShot, OgsGame } from '../core/OgsGame.ts'
import { forgetOwnGame, setOwnGame } from '../core/own-game.ts'
import { isCounted, nameOf, rememberOgsGame, winnerOf } from '../core/record.ts'
import { tellShot } from '../core/tell-shot.ts'
import { showCount } from './count.ts'
import { OPENING, type SessionState } from './session-state.ts'
import { hasNews, saidByPlayers } from './talk.ts'

const FLASH = 5000
const TOO_LONG = 6000

export class LiveSession {
  readonly id: number
  readonly state = createStore<SessionState>(() => OPENING)
  private readonly desk: Desk
  private readonly game: OgsGame
  private readonly told
  private queue = Promise.resolve()
  private asking = new AbortController()
  private isOver = false
  private flashTimer?: ReturnType<typeof setTimeout>
  private sentTimer?: ReturnType<typeof setTimeout>

  constructor(desk: Desk, id: number) {
    this.id = id
    this.desk = desk
    this.told = gameTeller(desk.signal)
    this.game = new OgsGame(id, {
      onData: () => this.refresh(),
      onMove: (move) => this.receive(move),
      onPhase: () => this.changePhase(),
      onRemoved: () => this.recount(),
      onUndo: () => this.publish(),
      onClock: () => this.publish(),
      onTalk: (talk) => this.hear(talk),
      onError: (text) => this.fail(text),
    })
    desk.signal.addEventListener('abort', () => {
      this.game.close()
      clearTimeout(this.flashTimer)
      clearTimeout(this.sentTimer)
    })
  }
  private get isGone(): boolean {
    return this.desk.signal.aborted
  }
  /** Законченную партию лист показывает только вместе с итогом. */
  private publish(): void {
    const { shot } = this.game
    if (shot) tellShot(this.told, shot)
    if (shot && shot.phase !== 'finished') this.state.setState({ stage: 'game', shot })
  }
  private then(step: () => Promise<void> | void): void {
    this.queue = this.queue.then(step).catch((error) => {
      if (!this.isGone) reportError(error)
    })
  }

  // Что говорит сервер

  private refresh(): void {
    this.arrived()
    const { me, phase, data } = this.game.shot!
    if (me && phase !== 'finished') setOwnGame({ id: this.id, foe: nameOf(data, otherColor(me)) })
    this.then(() => {
      if (this.isGone) return
      const shot = this.game.shot!
      const { table } = this.desk
      table.setView(wholeBoard(shot.data.width))
      const last = shot.moves.at(-1)?.point
      table.show(this.game.board())
      table.marks(last ? [{ point: last, kind: 'last' }] : [])
      table.seats(shot.me ?? 'B')
      if (shot.phase === 'stone removal') this.count()
    })
    this.changeStage()
  }
  private receive({ color, point }: Move): void {
    this.arrived()
    const { me, data } = this.game.shot!
    const foe = nameOf(data, color)
    this.state.setState({ isResigning: false })
    this.say(point || color === me ? '' : i18n.now.t('{foe} пасует.', { foe }))
    const after = this.game.board()
    this.then(async () => {
      if (this.isGone) return
      const { table } = this.desk
      table.marks([])
      if (!point) return void table.board.play({ color, point })
      if ((await table.put(point, color)) >= 0) return
      table.show(after)
      table.marks([{ point, kind: 'last' }])
    })
    this.publish()
    this.askMove()
  }
  private changePhase(): void {
    this.say('')
    this.state.setState({ isResigning: false })
    this.changeStage()
  }
  private changeStage(): void {
    const { shot } = this.game
    if (!shot) return
    if (shot.phase === 'finished') return this.finish(shot)
    if (shot.phase === 'stone removal')
      this.then(() => {
        if (this.isGone || this.game.shot?.phase !== 'stone removal') return
        this.count()
        this.askMove()
      })
    else this.desk.table.territory(null)
    this.publish()
    this.askMove()
  }
  private recount(): void {
    if (this.game.shot?.phase !== 'stone removal') return
    this.count()
    this.publish()
  }
  private count(): void {
    showCount(this.desk.table, this.game.board(), this.game.shot!.removed)
  }
  private finish(shot: GameShot): void {
    if (this.isOver || !shot.data.outcome) return
    this.isOver = true
    tellShot(this.told, shot)
    this.asking.abort()
    if (isCounted(shot.data)) this.count()
    forgetOwnGame(this.id)
    rememberOgsGame(this.id, shot)
    this.then(() => {
      if (this.isGone) return
      this.state.setState({ stage: 'over', shot })
      if (shot.me && winnerOf(shot.data) === shot.me) this.desk.cheer()
    })
  }
  private fail(text: string): void {
    if (this.isGone) return
    this.arrived()
    if (!this.game.shot) return this.state.setState({ stage: 'failed', failure: text })
    this.say(text)
    this.askMove()
  }

  // Ход на доске

  private askMove(): void {
    this.asking.abort()
    this.asking = new AbortController()
    const { shot } = this.game
    if (this.isGone || this.isOver || !shot?.me) return
    const { me, phase, turn } = shot
    const isCounting = phase === 'stone removal'
    if (!isCounting && (phase !== 'play' || turn !== me || this.state.getState().isSent)) return
    this.desk.table.askMove(isCounting ? null : me, this.asking.signal).then(
      (point) => (isCounting ? this.toggleDead(point) : this.choose(point, me)),
      () => {},
    )
  }
  private toggleDead(point: Point): void {
    const board = this.game.board()
    if (board.at(point)) this.game.mark(board.group(point), !this.game.shot!.removed.includes(point))
    this.askMove()
  }
  private choose(point: Point, me: Color): void {
    if (this.desk.table.at(point) || this.game.board().refusal(me, point)) {
      this.say(i18n.now.t('Сюда нельзя. Выберите другое место.'))
      return this.askMove()
    }
    this.submit(point)
  }
  private submit(point: Point | null): void {
    const { t } = i18n.now
    const before = this.game.shot!.moves.length
    if (!this.game.play(point)) {
      this.say(t('Нет связи, ход не ушёл.'))
      return this.askMove()
    }
    this.say('')
    this.state.setState({ isResigning: false, isSent: true })
    if (point) this.desk.table.preview(point, this.game.shot!.me!)
    clearTimeout(this.sentTimer)
    this.sentTimer = setTimeout(() => {
      this.arrived()
      if (this.game.shot?.moves.length !== before) return
      this.say(t('Ход не дошёл. Попробуйте ещё раз.'))
      this.game.reload()
    }, TOO_LONG)
  }
  private arrived(): void {
    clearTimeout(this.sentTimer)
    if (this.state.getState().isSent) this.desk.table.preview(null)
    this.state.setState({ isSent: false })
  }

  // Переписка

  private hear(all: SessionState['talk']): void {
    const talk = saidByPlayers(all, this.game.shot)
    if (hasNews(this.state.getState().talk, talk, this.game.shot)) knock(0.3)
    this.state.setState({ talk })
  }
  /** Ушла ли реплика. На экран она попадёт, когда её вернёт сервер. */
  talk(text: string): Promise<boolean> {
    const isSent = this.game.say(text)
    if (!isSent) this.say(i18n.now.t('Нет связи, сообщение не ушло.'))
    return Promise.resolve(isSent)
  }

  // Кнопки

  private say(flash: string): void {
    clearTimeout(this.flashTimer)
    this.state.setState({ flash })
    if (flash) this.flashTimer = setTimeout(() => this.state.setState({ flash: '' }), FLASH)
  }
  pass(): void {
    this.asking.abort()
    this.submit(null)
  }
  askUndo(): void {
    this.game.askUndo()
    this.say(i18n.now.t('Просьба вернуть ход отправлена.'))
  }
  giveUndo(): void {
    this.game.giveUndo()
  }
  refuseUndo(): void {
    this.game.forgetUndo()
  }
  askResign(isResigning: boolean): void {
    this.say('')
    this.state.setState({ isResigning })
  }
  /** Пока сделано меньше двух ходов, партию отменяют, а не сдают. */
  resign(): void {
    if (this.game.shot!.moves.length < 2) this.game.cancel()
    else this.game.resign()
  }
  agree(): void {
    this.game.agree()
    this.say(i18n.now.t('Ждём соперника.'))
  }
  resume(): void {
    this.game.resume()
  }
}
