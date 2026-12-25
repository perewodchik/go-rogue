// Залы Fox: на какой доске, с каким временем и сколько там людей.
import type { FoxHall } from '@tropa/protocol'
import { FoxRefusal } from './enter.ts'
import type { Gate } from './Gate.ts'
import { HALLS, SERVICE } from './names.ts'
import type { Message } from './wire.ts'

/** Обычная партия: без захвата, магии и ставок. */
const PLAIN_GAME = 1
const PLAIN_RULES = 0
const SIZES = [9, 13, 19]

const STAGE = 15e3
/** Входит в залы. unfinished: не осталось ли начатой партии. */
export async function enterHalls(gate: Gate): Promise<{ halls: FoxHall[]; unfinished: Message }> {
  gate.send(SERVICE.halls, HALLS.login, { 1: true })
  const hello = await gate.wait(SERVICE.halls, HALLS.login, STAGE)
  if (hello.signed(1)) throw new FoxRefusal('refused')
  gate.startBeating()
  const ask = (id: number) => {
    gate.send(SERVICE.halls, id)
    return gate.wait(SERVICE.halls, id, STAGE)
  }
  const [list, people, unfinished] = await Promise.all([
    ask(HALLS.list),
    ask(HALLS.people),
    ask(HALLS.unfinished),
  ])
  return { halls: countPeople(readHalls(list), people), unfinished }
}

function readHalls(answer: Message): FoxHall[] {
  const halls = new Map<number, FoxHall>()
  for (const one of answer.all(1)) {
    const id = one.number(1)
    const hall = { id, n: one.number(2), main: one.signed(3), periods: one.signed(4), byo: one.signed(5) }
    const isPlain = one.number(12) === PLAIN_GAME && one.number(7) === PLAIN_RULES && SIZES.includes(hall.n)
    // У зала «без часов» время отрицательное, а искать в нём живого соперника негде.
    const hasTime = hall.main >= 0 && hall.periods >= 0 && (hall.periods ? hall.byo > 0 : hall.main > 0)
    if (id && isPlain && hasTime) halls.set(id, { ...hall, people: null })
  }
  return [...halls.values()].sort((a, b) => a.n - b.n || a.main - b.main || a.byo - b.byo || a.id - b.id)
}

export function countPeople(halls: readonly FoxHall[], answer: Message): FoxHall[] {
  if (answer.signed(1)) return [...halls]
  const counts = new Map(answer.all(2).map((one) => [one.number(1), one.number(2)]))
  return halls.map((hall) => ({ ...hall, people: counts.get(hall.id) ?? null }))
}
