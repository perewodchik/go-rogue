// Вход в Fox: пароль проверяет входной сервер, он же говорит, к какому игровому подключаться.
import { createHash, randomBytes } from 'node:crypto'
import type { FoxFlaw, FoxPlayer, FoxStep } from '@tropa/protocol'
import type { Frame } from './frames.ts'
import { Gate } from './Gate.ts'
import { type Address, Link } from './Link.ts'
import { CLIENT_VERSION, ENTRY, GATE, SERVICE, WRONG_PASSWORD } from './names.ts'
import { encode, Message } from './wire.ts'

const STAGE = 15e3

/** Fox ответил «нет». Повторять с тем же паролем нет смысла. */
export class FoxRefusal extends Error {
  readonly flaw: FoxFlaw

  constructor(flaw: FoxFlaw) {
    super(flaw)
    this.flaw = flaw
  }
}

export interface Login {
  name: string
  /** Fox ждёт вместо пароля его MD5. Сам пароль нигде не остаётся. */
  secret: string
  /** Номер устройства, случайный. */
  device: string
}
export const makeLogin = (name: string, password: string): Login => ({
  name,
  secret: createHash('md5').update(password).digest('hex'),
  device: randomBytes(6).toString('hex').toUpperCase(),
})

interface Pass {
  uid: number
  token: Buffer
  user: FoxPlayer
}
function readPass({ type, body }: Frame): Pass | undefined {
  if (type !== ENTRY.loggedIn) return undefined
  const answer = new Message(body)
  const account = answer.one(3)
  const uid = answer.number(2) || account.number(1)
  const token = answer.bytes(8)
  const code = answer.signed(1)
  if (code || !uid || !token.length) throw new FoxRefusal(code === WRONG_PASSWORD ? 'password' : 'refused')
  const name = account.text(2).trim() || account.text(3).trim()
  return { uid, token, user: { name, grade: account.has(4) ? account.signed(4) : null, bot: false, uid } }
}

function readGateway({ type, body }: Frame): Address | undefined {
  if (type !== ENTRY.serverList) return undefined
  const servers = new Message(body).all(3)
  const server = servers.find((one) => one.number(1) === 1) ?? servers[0]
  if (!server) return undefined
  const address = { host: server.text(21), port: server.number(22) }
  if (!/^[\w.:-]{1,255}$/.test(address.host) || address.port < 1 || address.port > 65535)
    throw new FoxRefusal('refused')
  return address
}

export async function enterFox(
  entry: Address,
  { name, secret, device }: Login,
  signal: AbortSignal,
  onStep: (step: FoxStep) => void,
): Promise<{ gate: Gate; user: FoxPlayer }> {
  onStep('login')
  const link = await Link.open(entry, signal)
  link.send(
    ENTRY.login,
    encode({ 1: name, 2: 'foxwq', 3: secret, 4: 8, 5: CLIENT_VERSION, 6: false, 7: device, 9: false }),
  )
  const { uid, token, user } = await link.wait(readPass, STAGE)
  onStep('server')
  link.send(ENTRY.servers, encode({ 1: uid, 2: false }))
  link.send(ENTRY.services, encode({ 1: uid }))
  const gateway = await link.wait(readGateway, STAGE)
  const gate = new Gate(await Link.open(gateway, signal), uid)
  gate.send(SERVICE.gate, GATE.login, { 1: token })
  const answer = await gate.wait(SERVICE.gate, GATE.login, STAGE)
  if (answer.signed(1)) throw new FoxRefusal('refused')
  return { gate, user }
}
