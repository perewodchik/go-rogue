// Где стоит окно анализа и сколько в нём места. Главная величина одна: ширина доски. Окно облегает доску
// и кнопки, поэтому пустого места в нём не бывает, как его ни тяни.
export interface Room {
  width: number
  height: number
}
export interface Box extends Room {
  x: number
  y: number
}
/** float: летает. left и right: колонка у края. full: крупно, посередине. */
export type Mode = 'float' | 'left' | 'right' | 'full'
export interface Spot {
  x: number
  y: number
}
export interface Place {
  mode: Mode
  /** Где стоит, когда летает. null: ещё не двигали, стоит справа посередине. */
  x: number | null
  y: number | null
  /** Ширина доски. */
  side: number
  /** Колонку или крупное окно отодвинули: размер прежний, место своё. */
  at?: Spot | null
}
/** Высоты рядов. Стили берут их отсюда же. */
export interface Parts {
  head: number
  status: number
  moves: number
  tabs: number
  part: number
  gap: number
  pad: number
}
export interface Layout {
  box: Box
  board: Room
  parts: Parts
  /** Кнопки справа от доски, а не под ней. */
  isWide: boolean
  /** Хватает места на все разделы сразу, вкладки не нужны. */
  isRoomy: boolean
}

const USUAL: Parts = { head: 48, status: 44, moves: 44, tabs: 44, part: 132, gap: 8, pad: 12 }
const TIGHT: Parts = { head: 44, status: 36, moves: 44, tabs: 40, part: 104, gap: 6, pad: 10 }
/** Ниже этого экран тесный: телефон на боку или самый маленький. */
const LOW = 600
/** Ширина кнопок справа от доски. */
const PANEL = 360
const BETWEEN = 16
/** Меньше этой доски в пункты 19×19 не попасть. */
const LEAST = 260
const USUAL_SIDE = 380
/** Сначала окно меню не закрывает, если помещается под ним. */
const UNDER_MENU = 116
const MOST_FLOAT = 640
/** Кнопкам под доской нужна доска не мельче этой, иначе они встают справа. */
const LEAST_TALL = 344
/** Поля крупного окна: сбоку остаётся место кнопке замечаний. */
const ASIDE = 92

const within = (value: number, from: number, to: number) => Math.max(from, Math.min(to, value))
const edgeOf = (room: Room) => (room.height < LOW ? 8 : 16)

const panelHeight = ({ status, moves, tabs, part, gap }: Parts) => status + moves + tabs + part + gap * 3
/** Счёт, ходы и три раздела подряд. */
const roomyHeight = ({ status, moves, part, gap }: Parts) => status + moves + part * 3 + gap * 4
/** Всё, кроме доски, когда кнопки под ней. */
const underBoard = (parts: Parts) => parts.head + parts.gap + panelHeight(parts) + parts.pad

/** Колонка во всю высоту помещается не на каждом экране. */
export const canDock = (room: Room) => room.height >= 660 && room.width >= 900

export const START: Place = { mode: 'float', x: null, y: null, side: USUAL_SIDE }

/** ratio: высота доски при ширине 1. */
export function layoutOf(place: Place, room: Room, ratio: number): Layout {
  if (keepsSize(place, room)) {
    const layout = place.mode === 'full' ? fullLayout(room, ratio) : dockLayout(place, room, ratio)
    return place.at ? { ...layout, box: hang(layout.box, place.at, room) } : layout
  }
  const layout = floatLayout(place, room, ratio)
  const { width, height } = layout.box
  // Колонка на маленьком экране не помещается: окно просто стоит у того же края.
  const x = place.mode === 'left' ? 0 : place.mode === 'right' ? null : place.x
  const spot = { x: x ?? room.width - width, y: place.y ?? Math.max(UNDER_MENU, (room.height - height) / 2) }
  return { ...layout, box: settle({ ...layout.box, ...spot }, room) }
}

/** У крупного окна и колонки размер свой, от доски он не зависит. */
const keepsSize = ({ mode }: Place, room: Room) => mode === 'full' || (mode !== 'float' && canDock(room))

function floatLayout({ side }: Place, room: Room, ratio: number): Layout {
  const parts = room.height < LOW ? TIGHT : USUAL
  const { pad, head } = parts
  const free = { width: room.width - edgeOf(room) * 2, height: room.height - edgeOf(room) * 2 }
  const tall = Math.min(free.width - pad * 2, (free.height - underBoard(parts)) / ratio)
  const isWide = tall < LEAST_TALL
  const beside = pad * 2 + BETWEEN + PANEL
  const wide = Math.min(free.width - beside, (free.height - head - pad) / ratio)
  const most = Math.floor(Math.min(isWide ? wide : tall, MOST_FLOAT))
  const width = Math.round(within(side, Math.min(isWide ? LEAST : LEAST_TALL, most), most))
  const board = { width, height: Math.round(width * ratio) }
  const size = isWide
    ? { width: width + beside, height: head + Math.max(board.height, panelHeight(parts)) + pad }
    : { width: width + pad * 2, height: board.height + underBoard(parts) }
  return { box: { x: 0, y: 0, ...size }, board, parts, isWide, isRoomy: false }
}

const DOCK_EDGE = 8
function dockLayout({ mode, side }: Place, room: Room, ratio: number): Layout {
  const parts = USUAL
  const height = room.height - DOCK_EDGE * 2
  const most = Math.floor(Math.min((height - underBoard(parts)) / ratio, room.width * 0.45))
  const width = Math.round(within(side, Math.min(LEAST_TALL, most), most))
  const board = { width, height: Math.round(width * ratio) }
  const box = { width: width + parts.pad * 2, height, x: DOCK_EDGE, y: DOCK_EDGE }
  if (mode === 'right') box.x = room.width - box.width - DOCK_EDGE
  const left = height - parts.head - board.height - parts.gap - parts.pad
  return { box, board, parts, isWide: false, isRoomy: left >= roomyHeight(parts) }
}

function fullLayout(room: Room, ratio: number): Layout {
  const parts = room.height < LOW ? TIGHT : USUAL
  const { head, pad } = parts
  const edge = edgeOf(room)
  const free = room.width - (room.width < 1100 ? edge : ASIDE) * 2 - pad * 2 - BETWEEN - PANEL
  const most = Math.min(free, (room.height - edge * 2 - head - pad) / ratio)
  const width = Math.floor(Math.max(most, LEAST / 2))
  const board = { width, height: Math.round(width * ratio) }
  const inside = Math.max(board.height, panelHeight(parts))
  const size = { width: width + pad * 2 + BETWEEN + PANEL, height: head + inside + pad }
  const middle = (whole: number, part: number) => Math.round((whole - part) / 2)
  const box = { ...size, x: middle(room.width, size.width), y: middle(room.height, size.height) }
  return { box, board, parts, isWide: true, isRoomy: inside >= roomyHeight(parts) }
}

/** Ближе этого к полю окно притягивается. */
const PULLS = 28
/** Столько большого окна остаётся на экране, чтобы вытянуть его обратно. */
const GRIP = 200
/** Большое окно почти во весь экран, поэтому ему можно уйти за край: под ним видно страницу. */
function hang(box: Box, at: Spot, room: Room): Box {
  const stops = [DOCK_EDGE, room.width - box.width - DOCK_EDGE]
  const x = stops.find((stop) => Math.abs(at.x - stop) < PULLS) ?? at.x
  const y = Math.abs(at.y - box.y) < PULLS ? box.y : at.y
  return {
    ...box,
    x: Math.round(within(x, GRIP - box.width, room.width - GRIP)),
    y: Math.round(within(y, DOCK_EDGE, room.height - USUAL.head)),
  }
}

/** Отпустили: окно целиком на экране и ровно стоит у края, если было рядом. */
export function settle(box: Box, room: Room, edge = edgeOf(room)): Box {
  const along = (at: number, size: number, whole: number) => {
    const most = Math.max(edge, whole - size - edge)
    const inside = within(at, edge, most)
    return Math.round(inside - edge < PULLS ? edge : most - inside < PULLS ? most : inside)
  }
  return { ...box, x: along(box.x, box.width, room.width), y: along(box.y, box.height, room.height) }
}

/** Окно взяли за шапку и ведут: размер не меняется, каким бы оно ни было. */
export function moveTo(place: Place, { x, y }: Spot, room: Room, ratio: number): Place {
  const next: Place = keepsSize(place, room) ? { ...place, at: { x, y } } : { ...place, mode: 'float', x, y }
  const { box } = layoutOf(next, room, ratio)
  const spot = { x: box.x, y: box.y }
  return next.at ? { ...next, at: spot } : { ...next, ...spot }
}

/** Что случится, если отпустить здесь: указатель у самого края экрана. */
export type Aim = 'left' | 'right' | 'full' | 'fold'
export function aimAt(x: number, y: number, room: Room): Aim | null {
  if (y >= room.height - 10) return 'fold'
  if (y <= 6) return 'full'
  if (!canDock(room)) return null
  return x <= 12 ? 'left' : x >= room.width - 12 ? 'right' : null
}

/** Свёрнутое окно: полоска. Её носят по всему экрану, и сама она не раскрывается. */
export const FOLDED = { width: 300, height: 44 }
export function foldedBox({ x, y }: Spot, room: Room): Box {
  const width = Math.min(FOLDED.width, room.width - DOCK_EDGE * 2)
  return settle({ x, y, width, height: FOLDED.height }, room, DOCK_EDGE)
}
/** Сначала полоска ложится вниз под серединой окна. Справа остаётся место кнопке замечаний. */
export function foldUnder({ x, width }: Box, room: Room): Spot {
  const bar = foldedBox({ x: 0, y: 0 }, room).width
  return { x: Math.min(x + (width - bar) / 2, room.width - bar - ASIDE), y: Infinity }
}

/** Какой край тянут: n, se и так далее. */
export type Edge = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw'
const EVERY: readonly Edge[] = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw']
/** У колонки тянется только край, который смотрит на страницу, у крупного окна никакой. */
export function edgesOf({ mode, at }: Place, room: Room): readonly Edge[] {
  if (mode === 'full') return []
  if (at && canDock(room)) return ['e', 'w']
  if (mode === 'float' || !canDock(room)) return EVERY
  return mode === 'left' ? ['e'] : ['w']
}

/** Растёт доска, окно за ней. Противоположный край стоит на месте, пока хватает экрана. */
export function stretch(place: Place, edge: Edge, dx: number, dy: number, room: Room, ratio: number): Place {
  const { box, board } = layoutOf(place, room, ratio)
  const right = edge.includes('e') ? dx : edge.includes('w') ? -dx : 0
  const down = edge.includes('s') ? dy : edge.includes('n') ? -dy : 0
  // За угол тянут вдоль диагонали доски.
  const by = edge.length === 2 ? (right + down * ratio) / (1 + ratio * ratio) : right || down / ratio
  const next = { ...place, side: board.width + by }
  const grown = layoutOf(next, room, ratio)
  if (place.mode !== 'float') {
    const x = edge.includes('w') ? box.x + box.width - grown.box.width : box.x
    return { ...next, side: grown.board.width, ...(place.at && { at: { ...place.at, x } }) }
  }
  return {
    mode: 'float',
    side: grown.board.width,
    x: edge.includes('w') ? box.x + box.width - grown.box.width : box.x,
    y: edge.includes('n') ? box.y + box.height - grown.box.height : box.y,
  }
}

/** Шторка на телефоне: доска почти во всю ширину, а на низком экране такая, чтобы поместились кнопки. */
export function sheetLayout(room: Room, ratio: number): Layout {
  const parts = room.height < LOW + 60 ? TIGHT : USUAL
  // Сверху видно страницу, а у высоких телефонов снизу ещё и полоска системы.
  const above = room.height < 700 ? 12 : 48
  const most = room.height - above - underBoard(parts)
  const width = Math.floor(Math.min(room.width - parts.pad * 2, most / ratio))
  const board = { width, height: Math.round(width * ratio) }
  const height = board.height + underBoard(parts)
  const box = { x: 0, y: room.height - height, width: room.width, height }
  return { box, board, parts, isWide: false, isRoomy: false }
}
/** Вверх шторка только пружинит. */
export const sheetShift = (dy: number): number => (dy >= 0 ? dy : -Math.sqrt(-dy) * 1.6)
/** Опустили на треть или смахнули. speed: пикселей в миллисекунду. */
export const letsGo = (dy: number, speed: number, height: number): boolean =>
  dy > height / 3 || (dy > 24 && speed > 0.5)
