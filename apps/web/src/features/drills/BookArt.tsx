// Сборник книжкой в три четверти: слева корешок, сверху срез страниц, спереди обложка со своей картинкой.
// Чем больше задач, тем толще.
import styles from './BookArt.module.css'

const WIDE = 128
const HIGH = 164
/** Шаг линий на обложке и радиус камня. */
const CELL = 20
const STONE = 9.5
const CREAM = '#fff4dc'

type Place = readonly [x: number, y: number]
interface Cover {
  color: string
  dark: string
  /** Где на обложке стоит левый верхний камень. */
  from: Place
  black: readonly Place[]
  white: readonly Place[]
  /** Пустые пункты, о которых весь сборник. */
  points: readonly Place[]
}
const COVERS = {
  /** Последнее дыхание: чей ход, тот и решает, жить ли камню. */
  atari: {
    color: '#b04455',
    dark: '#7c2938',
    from: [49.5, 48],
    black: [[1, 1]],
    white: [
      [1, 0],
      [0, 1],
      [1, 2],
    ],
    points: [[2, 1]],
  },
  /** Два глаза. */
  eyes: {
    color: '#2f7a68',
    dark: '#1b5245',
    from: [29.5, 48],
    black: [0, 1, 2].flatMap((y) =>
      [0, 1, 2, 3, 4].filter((x) => y !== 1 || x % 2 === 0).map((x) => [x, y] as const),
    ),
    white: [],
    points: [
      [1, 1],
      [3, 1],
    ],
  },
} satisfies Record<string, Cover>
export type CoverId = keyof typeof COVERS

export function BookArt({
  cover,
  author,
  tasks,
  isBegun,
}: {
  cover: CoverId
  author: string
  tasks: number
  isBegun: boolean
}) {
  const { color, dark, from, black, white, points }: Cover = COVERS[cover]
  const deep = Math.min(36, 14 + tasks / 36)
  const at = ([x, y]: Place) => ({ cx: from[0] + x * CELL, cy: from[1] + y * CELL })
  return (
    <svg className={styles['book']} viewBox="-40 -22 172 206" aria-hidden="true">
      {/* Тонкая книга стоит посередине, как и толстая. */}
      <g transform={`translate(${(deep - 36) / 2} 0)`}>
        {isBegun && <path d={`M98 ${HIGH - 6}v24l6-5 6 5v-24z`} fill="#e9a13b" />}
        <Pages deep={deep} color={color} dark={dark} />
        <Spine deep={deep} color={color} dark={dark} />
        <path d={`M0 0H${WIDE - 4}a4 4 0 014 4V${HIGH - 4}a4 4 0 01-4 4H0z`} fill={color} />
        <path d={lines(from)} stroke={CREAM} strokeWidth={1} opacity={0.34} />
        {points.map((point, i) => (
          <circle key={i} {...at(point)} r={STONE - 3} fill={color} stroke={CREAM} strokeWidth={2.4} />
        ))}
        {[...black, ...white].map((place, i) => {
          const { cx, cy } = at(place)
          const isBlack = i < black.length
          return (
            <g key={i}>
              <circle cx={cx + 1} cy={cy + 2} r={STONE} fill="#00000047" />
              <circle cx={cx} cy={cy} r={STONE} fill={isBlack ? '#1d2135' : '#fbf6ea'} />
              <circle cx={cx - 3.4} cy={cy - 3.8} r={2.6} fill="white" opacity={isBlack ? 0.28 : 0.9} />
            </g>
          )
        })}
        <path d={`M0 126h${WIDE}v${HIGH - 130}a4 4 0 01-4 4H0z`} fill={dark} />
        <text fontSize={12.5} x={WIDE / 2 + 5} y={149} textAnchor="middle" fill={CREAM}>
          {author}
        </text>
        {/* Сгиб, по которому открывается обложка. */}
        <path d={`M7 0v${HIGH}`} stroke="#00000038" strokeWidth={2.4} />
        <path d={`M9 0v${HIGH}`} stroke="white" strokeWidth={1} opacity={0.25} />
      </g>
    </svg>
  )
}

interface Side {
  deep: number
  color: string
  dark: string
}
/** На сколько дальний край выше ближнего. */
const RISE = 0.5
/** Точка на доле `part` толщины, если идти от обложки вглубь. */
const back = (deep: number, part: number): Place => [-deep * part, -deep * RISE * part]

/** Срез страниц между двумя крышками. */
function Pages({ deep, color, dark }: Side) {
  const [farX, farY] = back(deep, 1)
  const strip = (from: number, to: number, right: number) => {
    const [x0, y0] = back(deep, from)
    const [x1, y1] = back(deep, to)
    return `M${x0} ${y0}H${right + x0}L${right + x1} ${y1}H${x1}z`
  }
  const sheets = Array.from({ length: Math.round(deep / 4) }, (_, i) => (i + 1) / (Math.round(deep / 4) + 1))
  return (
    <>
      <path d={strip(0, 1, WIDE - 5)} fill="#f8efdb" />
      {/* Корешок круглый: страницы доходят и до его изгиба. */}
      <path d={`M0 0${bend(deep)}z`} fill="#e6d8b9" />
      {sheets.map((part) => {
        const [x, y] = back(deep, part)
        return <path key={part} d={`M${x} ${y}h${WIDE - 5}`} stroke="#cdbd9b" strokeWidth={0.7} />
      })}
      {/* Тень от передней крышки и край задней. */}
      <path d={strip(0, 0.16, WIDE - 3)} fill="#0000002b" />
      <path d={`M${farX} ${farY}h${WIDE - 3}`} stroke={dark} strokeWidth={3} strokeLinecap="round" />
      <path d={`M0 0h${WIDE - 4}`} stroke={color} strokeWidth={2} />
    </>
  )
}

/** Изгиб круглого корешка от обложки вглубь, на высоте `y`. */
function bend(deep: number, y = 0): string {
  const [farX, farY] = back(deep, 1)
  return `Q${farX * 0.62} ${farY * 0.32 + y} ${farX} ${farY + y}`
}

/** Корешок: круглый, с полосками. */
function Spine({ deep, color, dark }: Side) {
  const [farX, farY] = back(deep, 1)
  const band = (y: number, high: number) =>
    `M0 ${y}${bend(deep, y)}v${high}Q${farX * 0.62} ${farY * 0.32 + y + high} 0 ${y + high}z`
  const shade = `spine-${color.slice(1)}`
  return (
    <>
      <linearGradient id={shade}>
        <stop offset="0" stopColor="black" stopOpacity={0.5} />
        <stop offset="0.45" stopColor="black" stopOpacity={0.12} />
        <stop offset="0.7" stopColor="white" stopOpacity={0.1} />
        <stop offset="1" stopColor="black" stopOpacity={0.22} />
      </linearGradient>
      <path d={band(0, HIGH)} fill={color} />
      <path d={band(126, HIGH - 126)} fill={dark} />
      {[16, 22, 112].map((y) => (
        <path key={y} d={band(y, 2.4)} fill={CREAM} opacity={0.85} />
      ))}
      <path d={band(0, HIGH)} fill={`url(#${shade})`} />
    </>
  )
}

/** Линии доски на обложке, до самых краёв. */
function lines([left, top]: Place): string {
  const upTo = (end: number, start: number) =>
    Array.from({ length: Math.ceil(end / CELL) + 1 }, (_, i) => (start % CELL) + i * CELL).filter(
      (at) => at < end,
    )
  return (
    upTo(WIDE, left)
      .map((x) => `M${x} 0V126`)
      .join('') +
    upTo(126, top)
      .map((y) => `M0 ${y}H${WIDE}`)
      .join('')
  )
}
