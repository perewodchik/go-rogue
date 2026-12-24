// Игровой сервер Fox после входа: письма разным службам и пульс, без которого он отключает.
import type { Link } from './Link.ts'
import { CLIENT_VERSION, GATE, HALLS, LETTER, SERVICE } from './names.ts'
import type { Frame } from './frames.ts'
import { encode, type Fields, Message } from './wire.ts'

export interface Letter {
  service: number
  id: number
  /** Номер сервера внутри службы: у каждой партии он свой. */
  server: number
  message: Message
}

const BEAT = 5000
/** Столько молчания терпим. */
const SILENCE = 20e3
const PC = 32
const FOX_ACCOUNT = 6
const ENGLISH = 4

export class Gate {
  onLetter: (letter: Letter) => void = () => {}
  onBeat: () => void = () => {}
  onLost: () => void = () => {}
  readonly uid: number
  private readonly link: Link
  private readonly opened = Date.now()
  private heard = Date.now()
  private beating?: NodeJS.Timeout

  constructor(link: Link, uid: number) {
    this.link = link
    this.uid = uid
    link.onFrame = (frame) => {
      const letter = this.open(frame)
      if (letter) this.onLetter(letter)
    }
    link.onClose = () => {
      clearInterval(this.beating)
      this.onLost()
    }
  }

  send(service: number, id: number, fields: Fields = {}, server = 0): void {
    const head = encode({
      1: id,
      3: this.uid,
      5: PC,
      6: FOX_ACCOUNT,
      7: service,
      8: server,
      19: String(CLIENT_VERSION),
      20: ENGLISH,
    })
    const size = Buffer.alloc(2)
    size.writeUInt16BE(head.length)
    this.link.send(LETTER, Buffer.concat([size, head, encode(fields)]))
  }
  /** Ждёт письмо с таким номером. */
  wait(service: number, id: number, ms: number): Promise<Message> {
    return this.link.wait((frame) => {
      const letter = this.open(frame)
      return letter?.service === service && letter.id === id ? letter.message : undefined
    }, ms)
  }

  /** Сколько миллисекунд мы на связи: этим числом Fox меряет пульс. */
  get ticks(): number {
    return Date.now() - this.opened
  }
  startBeating(): void {
    const beat = () => {
      if (Date.now() - this.heard > SILENCE) return this.link.close()
      this.send(SERVICE.gate, GATE.beat, { 1: this.ticks })
      this.send(SERVICE.halls, HALLS.beat, { 1: this.ticks })
      this.onBeat()
    }
    beat()
    this.beating = setInterval(beat, BEAT).unref()
  }

  private open({ type, body }: Frame): Letter | null {
    this.heard = Date.now()
    if (type !== LETTER) return null
    const size = body.readUInt16BE()
    const head = new Message(body.subarray(2, 2 + size))
    const message = new Message(body.subarray(2 + size))
    return { service: head.number(7), id: head.number(1), server: head.number(8), message }
  }
}
