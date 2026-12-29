// Где стоит окно разбора: на компьютере его двигают и тянут за края, на телефоне это шторка снизу.
export interface Box {
  x: number
  y: number
  width: number
  height: number
}
export interface Room {
  width: number
  height: number
}
/** Меньше доска и кнопки не помещаются. */
const LEAST = { width: 320, height: 460 }
const USUAL = { width: 430, height: 760 }
const GAP = 16

const within = (value: number, from: number, to: number) => Math.max(from, Math.min(to, value))

/** Окно целиком на экране, даже если экран стал меньше. */
export function fit(box: Box, room: Room): Box {
  const width = within(box.width, Math.min(LEAST.width, room.width), room.width)
  const height = within(box.height, Math.min(LEAST.height, room.height), room.height)
  return {
    ...{ width, height },
    x: within(box.x, 0, room.width - width),
    y: within(box.y, 0, room.height - height),
  }
}
/** Ниже этого доска над кнопками не поместится. */
const LOW = 560
/** Место под кнопку замечаний в углу страницы. */
const FOOT = 84
/** Первый раз окно встаёт справа: доска, которую разбирают, чаще слева. */
export function firstBox(room: Room): Box {
  // Телефон на боку: доска слева от кнопок, окно во всю высоту.
  if (room.height < LOW) return fit({ x: GAP, y: 0, width: 720, height: room.height }, room)
  const free = room.height - GAP - FOOT
  const height = Math.min(USUAL.height, free)
  const { width } = USUAL
  return fit({ width, height, x: room.width - width - GAP, y: GAP + (free - height) / 2 }, room)
}

/** Какой край тянут: n, se и так далее. */
export type Edge = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw'
export const EDGES: readonly Edge[] = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw']

/** Противоположный край стоит на месте, даже когда окно уже не уменьшается. */
export function stretch(box: Box, edge: Edge, dx: number, dy: number, room: Room): Box {
  const next = { ...box }
  if (edge.includes('e')) next.width = within(box.width + dx, LEAST.width, room.width - box.x)
  if (edge.includes('s')) next.height = within(box.height + dy, LEAST.height, room.height - box.y)
  if (edge.includes('w')) {
    next.width = within(box.width - dx, LEAST.width, box.x + box.width)
    next.x = box.x + box.width - next.width
  }
  if (edge.includes('n')) {
    next.height = within(box.height - dy, LEAST.height, box.y + box.height)
    next.y = box.y + box.height - next.height
  }
  return next
}

/** Сколько на шторке занимает всё, кроме доски. */
const PARTS = 330
const LEAST_SHEET = 380
const ABOVE = 20
/** Опустили ниже этой доли прежней высоты: закрывают. */
const LETS_GO = 0.72

/** share: доля окна, на которой шторку оставили. */
export function sheetHeight(share: number | null, room: Room): number {
  const most = room.height - ABOVE
  const usual = Math.min(room.width, room.height) + PARTS
  return within(share === null ? usual : share * room.height, Math.min(LEAST_SHEET, most), most)
}
/** Шторку тянут: выше она растёт, а ниже наименьшей высоты уезжает за край целиком. */
export function pull(
  height: number,
  dy: number,
  room: Room,
): { height: number; drop: number; closes: boolean } {
  const most = room.height - ABOVE
  const wanted = height - dy
  const least = Math.min(LEAST_SHEET, most)
  return {
    height: within(wanted, least, most),
    drop: Math.max(0, least - wanted),
    closes: dy > 0 && wanted < Math.min(height, least * 1.25) * LETS_GO,
  }
}
