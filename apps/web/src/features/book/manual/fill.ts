// Раскладка главы по страницам книги. Из всех способов разбить её на страницы берём самый красивый:
// доски крупные, пустого места мало, рисунок и слова о нём рядом, последний разворот заполнен.

/** Кусок главы. rest: высота без доски. */
export interface Piece {
  rest: number
  hasBoard: boolean
  /** Продолжает прошлый кусок. */
  isGlued: boolean
}
export interface Placed {
  /** Которая страница, с нуля: чётная слева от сгиба. */
  page: number
  y: number
  board: number
}
export interface Sheet {
  height: number
  width: number
}
/** Доли высоты страницы: доска, на которую приятно смотреть, и самая большая. */
const NICE = 0.42
const MOST = 0.68
/** Меньше на доске ничего не разобрать, пиксели. */
const SMALLEST = 168
/** Просвет перед новым подзаголовком. */
const GAP = 14
/** Чем плох каждый недостаток. Подобрано на всех главах трёх языков. */
const COST = {
  page: 60,
  smallBoard: 2200,
  blank: 1000,
  lastBlank: 40,
  cut: 160,
  cutWords: 60,
  odd: 640,
  /** Заголовок главы один на странице. */
  leadAlone: 700,
  over: 5000,
}

interface Way {
  cost: number
  /** С каких кусков начинаются страницы. */
  starts: number[]
}

export function fill(pieces: Piece[], sheet: Sheet): Placed[] {
  // ways[k][p]: лучший способ разложить первые k кусков на чётное или нечётное число страниц.
  const ways: (Way | undefined)[][] = [[{ cost: 0, starts: [] }, undefined]]
  for (let to = 1; to <= pieces.length; to++) {
    const best: (Way | undefined)[] = [undefined, undefined]
    for (let from = 0; from < to; from++) {
      const own = pageCost(pieces, from, to, sheet)
      ways[from]!.forEach((way, parity) => {
        if (!way) return
        const cost = way.cost + own
        if (cost < (best[1 - parity]?.cost ?? Infinity))
          best[1 - parity] = { cost, starts: [...way.starts, from] }
      })
    }
    ways.push(best)
  }
  const [even, odd] = ways.at(-1)!
  const { starts } = even && even.cost <= (odd?.cost ?? Infinity) + COST.odd ? even : odd!
  return starts.flatMap((from, page) => placeOn(pieces, from, starts[page + 1] ?? pieces.length, sheet, page))
}

function pageCost(pieces: Piece[], from: number, to: number, sheet: Sheet): number {
  const { free, board, boards } = measure(pieces, from, to, sheet)
  const blank = Math.max(0, free - boards * board) / sheet.height
  const nice = Math.min(sheet.width, sheet.height * NICE)
  const small = boards ? Math.max(0, nice - board) / nice : 0
  const over = Math.max(0, boards * board - free)
  const first = pieces[from]!
  const cut = first.isGlued ? (pieces[from - 1]!.hasBoard ? COST.cut : COST.cutWords) : 0
  const empty = to === pieces.length ? COST.lastBlank : COST.blank
  const lead = from === 0 && to === 1 && pieces.length > 1 ? COST.leadAlone : 0
  return (
    COST.page + lead + cut + small ** 2 * COST.smallBoard + blank ** 2 * empty + (over && COST.over + over)
  )
}

function measure(pieces: Piece[], from: number, to: number, { height, width }: Sheet) {
  let free = height
  let boards = 0
  for (let i = from; i < to; i++) {
    free -= pieces[i]!.rest + gapOf(pieces, i, from)
    if (pieces[i]!.hasBoard) boards++
  }
  const board = Math.floor(Math.max(SMALLEST, Math.min(width, height * MOST, free / (boards || 1))))
  return { free, boards, board }
}
const gapOf = (pieces: Piece[], i: number, from: number): number =>
  i > from && !pieces[i]!.isGlued ? GAP : 0

function placeOn(pieces: Piece[], from: number, to: number, sheet: Sheet, page: number): Placed[] {
  const { board } = measure(pieces, from, to, sheet)
  let low = 0
  return pieces.slice(from, to).map(({ rest, hasBoard }, i) => {
    const y = low + gapOf(pieces, from + i, from)
    low = y + rest + (hasBoard ? board : 0)
    return { page, y, board: hasBoard ? board : 0 }
  })
}
