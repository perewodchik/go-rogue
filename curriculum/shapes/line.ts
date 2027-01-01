// Показательная линия: сильнейшие ходы обеих сторон, пока спорить есть о чём.
import type { Point } from '../../packages/go/src/index.ts'
import type { Judge, Stand, Worth } from '../cho/judge.ts'

/** Длиннее линию на доске не прочитать. */
const LONGEST = 9

/**
 * me в judge добивается своего, соперник мешает. isFirst: начинает me, begin: этими ходами по очереди.
 * Записанное начало проверяем: хуже сильнейшего в нём быть не должно ни одного хода.
 * Обе стороны ходят лучшим образом. Конец там, где соперник больше ничем не грозит.
 */
export function lineOf(judge: Judge, isFirst: boolean, begin = ''): Point[] {
  const { me, rival, goal } = judge
  const line: Point[] = []
  const given = begin ? (begin.split(' ') as Point[]) : []
  let stand = judge.start
  const worth = judge.worth(stand, isFirst ? me : rival, 4)
  if (!worth) throw new Error('линии нет: добиться своего нельзя')
  if (!isFirst) {
    const first = resist(stand)
    if (!first) return line
    line.push(first.point)
    stand = first.next
  }
  while (line.length < LONGEST) {
    const own = isGiven() ? pick(waysOf(stand)) : best(stand)
    line.push(own.point)
    stand = own.next
    const reply = judge.isTaken(stand) ? null : isGiven() ? pick(holdsOf(stand)) : resist(stand)
    if (!reply || line.length + 2 > LONGEST) return line
    line.push(reply.point)
    stand = reply.next
  }
  return line

  function isGiven() {
    return line.length < given.length
  }
  function pick<T extends { point: Point }>(list: T[]): T {
    const point = given[line.length]
    const own = list.find((one) => one.point === point)
    if (!own) throw new Error(`${begin}: ход ${point} не лучший`)
    return own
  }
  /** Ответы соперника, после которых большего, чем обещано, не добиться. */
  function holdsOf(from: Stand) {
    return judge.options(from, rival).flatMap((point) => {
      const next = point === null ? null : judge.move(from, point, rival)
      return next && judge.worth(next, me, 4) <= worth ? [{ point: point!, next }] : []
    })
  }
  function waysOf(from: Stand) {
    return judge.options(from, me).flatMap((point) => {
      const next = point === null ? null : judge.move(from, point, me)!
      return next && judge.worth(next, rival, worth) >= worth ? [{ point: point!, next }] : []
    })
  }
  /** Чем меньше у соперника угроз после хода, тем ход понятнее. */
  function best(from: Stand) {
    const ways = waysOf(from).map((own) => ({ ...own, threats: threatsOf(own.next).length, length: goal === 'kill' ? (judge.distance(own.next, rival) ?? 99) : 0 }))
    return ways.sort((a, b) => a.threats - b.threats || a.length - b.length)[0]!
  }
  /** Ходы, на которые надо отвечать. */
  function threatsOf(from: Stand) {
    return judge.options(from, rival).flatMap((point) => {
      if (point === null) return []
      const next = judge.move(from, point, rival)!
      if (judge.isTaken(next)) return []
      return needs(judge.worth(judge.move(next, null, me)!, rival, worth), worth) ? [{ point, next }] : []
    })
  }
  /** Угроза, на которую верных ответов меньше всего. */
  function resist(from: Stand) {
    const list = threatsOf(from).map((own) => ({ ...own, ways: waysOf(own.next).length, length: goal === 'kill' ? (judge.distance(own.next, me) ?? 99) : 0 }))
    return list.sort((a, b) => a.ways - b.ways || b.length - a.length)[0]
  }
}
const needs = (now: Worth, wanted: Worth) => now < wanted
