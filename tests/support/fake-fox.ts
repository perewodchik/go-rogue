// Fox понарошку: входной и игровой сервер на одном порту. Отвечает теми же сообщениями, что и настоящий.
import { createHash } from 'node:crypto'
import { createServer, type Server, type Socket } from 'node:net'
import { type Frame, FrameReader, packFrame } from '../../apps/server/src/fox/frames.ts'
import { ENTRY, GAME, GATE, HALLS, LETTER, SERVICE } from '../../apps/server/src/fox/names.ts'
import { HALL_LIST } from './fox-halls.ts'
import { countdown, FOE, join, many, ME, ROOM, ruleOf, SERVER, usersOf } from './fox-fields.ts'
import { encode, type Fields, Message } from '../../apps/server/src/fox/wire.ts'

export const FOX_LOGIN = { name: 'tester', password: 'fox-test-1' }
type Stone = [color: 1 | 2, x: number, y: number] | [color: 1 | 2, pass: null]
interface Seen {
  service: number
  id: number
  server: number
  message: Message
}
export class FakeFox {
  readonly seen: Seen[] = []
  logins = 0
  /** Сколько раз человек оказывался на игровом сервере дважды: настоящий Fox выбрасывает первого. */
  doubles = 0
  /** Какой пароль подходит. */
  password = FOX_LOGIN.password
  /** Какой код ответить на следующее сообщение с таким номером. */
  readonly refuse = new Map<number, number>()
  /** На эти сообщения не отвечать. */
  readonly ignore = new Set<number>()
  size = 9
  myColor: 1 | 2 = 1
  isPlaying = false
  moves: Stone[] = []
  step = 0
  private gate: Socket | null = null
  /** Кто сейчас на игровом сервере. */
  readonly online = new Set<Socket>()
  private readonly sockets = new Set<Socket>()
  private readonly server: Server

  private constructor() {
    this.server = createServer((socket) => {
      const reader = new FrameReader()
      this.sockets.add(socket)
      socket.on('error', () => {})
      socket.on('close', () => {
        this.sockets.delete(socket)
        this.online.delete(socket)
      })
      socket.on('data', (chunk) => reader.push(chunk).forEach((frame) => this.hear(socket, frame)))
    })
  }
  static async open(port = 0): Promise<FakeFox> {
    const fox = new FakeFox()
    await new Promise<void>((ready) => fox.server.listen(port, '127.0.0.1', ready))
    return fox
  }
  get address(): string {
    return `127.0.0.1:${this.port}`
  }
  private get port(): number {
    return (this.server.address() as { port: number }).port
  }
  close(): Promise<void> {
    this.drop()
    return new Promise((done) => this.server.close(() => done()))
  }
  /** Обрывает связь. */
  drop(): void {
    for (const socket of this.sockets) socket.destroy()
  }
  last(id: number): Seen | undefined {
    return this.seen.findLast((one) => one.id === id)
  }

  // Что происходит на Fox

  kick(): void {
    this.tell(SERVICE.gate, GATE.kicked, { 1: 51001 })
  }
  giveUpSearch(): void {
    this.tell(SERVICE.halls, HALLS.searchTimeout, {})
  }
  /** Соперник нашёлся. */
  startMatch({ size = 9, me = 1 as 1 | 2 } = {}): void {
    Object.assign(this, { size, myColor: me, isPlaying: true, moves: [], step: 0 })
    const head = {
      1: ruleOf(this.size),
      3: 1_790_000_000_030_042_872n,
      6: ROOM[3],
      7: ROOM[4],
      11: ROOM[1],
      12: ROOM[2],
    }
    this.game(GAME.start, join(head, { 13: ROOM[4] }, many(9, usersOf(this.myColor)), { 26: ROOM }))
    this.tell(SERVICE.halls, HALLS.entered, { 1: 0, 2: ROOM[1], 3: ROOM[2], 4: ROOM[3], 7: ROOM[4] })
  }
  /** Ход соперника. x, y от левого верхнего угла. */
  play(x: number, y: number): void {
    this.lay([this.foeColor, x, y])
  }
  pass(): void {
    this.lay([this.foeColor, null])
  }
  /** Партия идёт дальше, а мы об этом не знаем. */
  playSilently(x: number, y: number): void {
    this.moves.push([this.foeColor, x, y])
    this.step++
  }
  askCount(): void {
    this.game(GAME.counted, { 1: 0, 2: 1, 7: 20, 10: ROOM })
  }
  offerCount(black: number, winner: 1 | 2, map = ''): void {
    const bits = Buffer.alloc(4)
    bits.writeFloatLE(black)
    // Дробь лежит четырьмя байтами: вид поля 5.
    const points = Buffer.concat([Buffer.from([(6 << 3) | 5]), bits])
    this.game(GAME.counted, join({ 1: 0, 2: 2, 5: map }, points, { 8: winner, 10: ROOM }))
  }
  answerCount(yes: boolean, type: 1 | 2): void {
    this.game(GAME.answered, { 1: yes, 2: type, 3: ROOM })
    if (!yes) this.game(GAME.clockAgain, { 1: 3, 2: countdown(this.turn === this.myColor), 3: ROOM })
  }
  leaveFoe(seconds: number): void {
    this.game(GAME.gone, { 1: FOE, 2: seconds, 4: ROOM })
  }
  returnFoe(): void {
    this.game(GAME.back, { 1: FOE, 2: ROOM })
  }
  askUndo(): void {
    this.game(GAME.undoAsked, { 1: FOE, 2: 0, 3: ROOM })
  }
  askDraw(): void {
    this.game(GAME.drawAsked, { 1: FOE, 2: 0, 3: ROOM })
  }
  /** Ответ соперника на нашу просьбу. */
  replyUndo(yes: boolean): void {
    this.game(GAME.undoReplied, { 1: yes, 2: ROOM })
    if (yes) this.undo(this.myColor)
  }
  replyDraw(yes: boolean): void {
    this.game(GAME.drawReplied, { 1: yes, 2: ROOM })
    if (yes) this.finish(3, 0, 1)
  }
  /** Снимает последний ход того, кто просил, и всё после него. */
  private undo(color: 1 | 2): void {
    this.moves.length = this.moves.findLastIndex(([one]) => one === color)
    this.step++
    this.game(GAME.undone, { 1: color === this.myColor ? ME : FOE, 4: { 1: this.step }, 5: ROOM })
  }
  finish(winner: 1 | 2 | 3, points: number, reason: number): void {
    this.isPlaying = false
    this.game(GAME.end, { 1: 0, 2: winner, 3: points, 4: reason, 13: ROOM })
    this.game(GAME.result, { 1: 0, 2: winner, 3: points, 4: reason, 18: ROOM })
  }

  // Ответы

  private hear(socket: Socket, { type, body }: Frame): void {
    if (type !== LETTER) return this.hearEntry(socket, type, new Message(body))
    const size = body.readUInt16BE()
    const head = new Message(body.subarray(2, 2 + size))
    const message = new Message(body.subarray(2 + size))
    const [service, id] = [head.number(7), head.number(1)]
    this.gate = socket
    this.online.add(socket)
    if (id === GATE.login && service === SERVICE.gate && this.online.size > 1) this.doubles++
    this.seen.push({ service, id, server: head.number(8), message })
    if (this.ignore.has(id)) return
    const code = this.refuse.get(id)
    if (code) {
      this.refuse.delete(id)
      return this.tell(service, id, { 1: code }, head.number(8))
    }
    this.answer(service, id, message)
  }
  private hearEntry(socket: Socket, type: number, message: Message): void {
    const say = (id: number, fields: Fields) => socket.write(packFrame({ type: id, body: encode(fields) }))
    if (type === ENTRY.login) {
      this.logins++
      const secret = createHash('md5').update(this.password).digest('hex')
      const isRight = message.text(1) === FOX_LOGIN.name && message.text(3) === secret
      if (!isRight) return void say(ENTRY.loggedIn, { 1: 111231 })
      say(ENTRY.loggedIn, {
        1: 0,
        2: ME,
        3: { 1: ME, 2: '小狐', 3: 'tester', 4: 20 },
        8: Buffer.from('token'),
      })
    }
    if (type === ENTRY.servers)
      say(ENTRY.serverList, { 3: { 1: 1, 5: '10.0.0.1', 6: 1, 21: '127.0.0.1', 22: this.port } })
  }
  private answer(service: number, id: number, message: Message): void {
    if (service === SERVICE.gate) return this.tell(service, id, { 1: 0 })
    if (service === SERVICE.game) return this.answerGame(id, message)
    if (id === HALLS.list) return this.tell(service, id, many(1, HALL_LIST))
    if (id === HALLS.people)
      return this.tell(
        service,
        id,
        join(
          { 1: 0 },
          many(2, [
            { 1: 100, 2: 6543 },
            { 1: 103, 2: 67 },
          ]),
        ),
      )
    if (id === HALLS.search) return this.tell(service, id, { 1: 0, 2: 1, 3: 60 })
    if (id === HALLS.unfinished)
      return this.tell(service, id, this.isPlaying ? { 1: 0, 2: ROOM[1], 3: SERVER, 4: 7 } : { 1: 107004 })
    this.tell(service, id, { 1: 0 })
  }
  private answerGame(id: number, message: Message): void {
    if (id === GAME.snapshot) return this.sendSnapshot()
    if (id === GAME.beat) return this.game(id, { 1: 1, 3: { 1: this.step }, 4: ROOM })
    this.game(id, { 1: 0 })
    if (id === GAME.ready) this.sendSnapshot()
    if (id === GAME.move) this.lay([this.myColor, message.number(1), message.number(2)])
    if (id === GAME.pass) this.lay([this.myColor, null])
    if (id === GAME.undoReply && message.number(1)) this.undo(this.foeColor)
    if (id === GAME.drawReply && message.number(1)) this.finish(3, 0, 1)
    if (id === GAME.resign)
      this.finish(this.foeColor, this.moves.length < 11 ? 0 : -1, this.moves.length < 11 ? 8 : 3)
  }
  private sendSnapshot(): void {
    if (!this.isPlaying) return this.game(GAME.snapshot, { 1: 1 })
    const moves = this.moves.map(([color, x, y]): Fields =>
      x === null ? { 1: 2, 4: color } : { 1: 1, 2: x, 3: y!, 4: color },
    )
    const tail = { 5: { 1: this.step }, 6: 3, 7: ROOM[3], 10: ROOM[4], 12: ROOM[1], 13: ROOM[2], 32: ROOM }
    this.game(
      GAME.snapshot,
      join({ 1: 0, 2: ruleOf(this.size) }, many(3, usersOf(this.myColor)), many(4, moves), tail),
    )
  }

  private get foeColor(): 1 | 2 {
    return this.myColor === 1 ? 2 : 1
  }
  private get turn(): 1 | 2 {
    return this.moves.at(-1)?.[0] === 1 ? 2 : 1
  }
  private lay(stone: Stone): void {
    this.moves.push(stone)
    this.step++
    const [color, x, y] = stone
    const uid = color === this.myColor ? ME : FOE
    if (x === null)
      this.game(GAME.passed, { 1: countdown(color === this.myColor), 2: { 1: this.step }, 3: uid, 7: ROOM })
    else
      this.game(GAME.moved, {
        1: x,
        2: y!,
        3: color,
        4: countdown(color === this.myColor),
        5: { 1: this.step },
        6: uid,
        12: ROOM,
      })
  }
  private game(id: number, fields: Fields | Buffer): void {
    this.tell(SERVICE.game, id, fields, SERVER)
  }
  private tell(service: number, id: number, fields: Fields | Buffer, server = 0): void {
    const head = encode({ 1: id, 3: ME, 7: service, 8: server })
    const size = Buffer.alloc(2)
    size.writeUInt16BE(head.length)
    const body = Buffer.concat([size, head, Buffer.isBuffer(fields) ? fields : encode(fields)])
    this.gate?.write(packFrame({ type: LETTER, body }))
  }
}
