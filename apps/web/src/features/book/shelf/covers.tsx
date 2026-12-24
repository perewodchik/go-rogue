// Обложки нарисованы кодом и берут цвета темы.
const INK = '#20243A'
const SHELL = '#FFFDF6'

/** Тетрадь с закладками: по одной на каждую из последних записок, цветом того, кто её отдал. */
export function NotesCover({ slips }: { slips: string[] }) {
  return (
    <svg viewBox="0 0 300 400" aria-hidden="true">
      <g>
        {slips.map((color, i) => {
          const x = 62 + (slips.length > 1 ? (i * 168) / (slips.length - 1) : 60)
          const height = 26 + ((i * 37) % 22)
          const angle = ((i * 53) % 17) - 8
          const turn = `rotate(${angle} ${x} 60)`
          return (
            <rect
              key={i}
              x={x - 17}
              y={40 - height}
              width={38}
              height={90}
              rx={3}
              fill={color}
              transform={turn}
            />
          )
        })}
      </g>
      <path d="M26 36h254a8 8 0 018 8v336a8 8 0 01-8 8H26z" fill="var(--leaf)" />
      <path d="M280 46v332M272 44v336" stroke="var(--leaf-edge)" strokeWidth={3} />
      <path
        d="M30 30h236a12 12 0 0112 12v328a12 12 0 01-12 12H30a14 14 0 01-14-14V44a14 14 0 0114-14z"
        fill="var(--accent)"
      />
      <path d="M30 30h26v352H30a14 14 0 01-14-14V44a14 14 0 0114-14z" fill="var(--accent-2)" />
      <path
        d="M36 56v24M36 98v24M36 140v24M36 182v24M36 224v24M36 266v24M36 308v24M36 344v14"
        stroke="var(--accent-ink)"
        strokeWidth={4}
        strokeLinecap="round"
        opacity={0.75}
      />
      <Slip />
      <path d="M250 30h12v352h-12z" fill="var(--accent-2)" />
    </svg>
  )
}

/** Листок с двумя камнями на обложке тетради. */
const Slip = () => (
  <g transform="rotate(-5 160 280)">
    <path d="M88 206h128l26 26v112H88z" fill="var(--leaf)" />
    <path d="M216 206v26h26z" fill="var(--leaf-edge)" />
    <path d="M106 238h84M106 258h112" stroke="var(--leaf-edge)" strokeWidth={7} strokeLinecap="round" />
    <circle cx={142} cy={304} r={24} fill={INK} />
    <circle cx={188} cy={304} r={24} fill={SHELL} stroke="#C9BFA9" strokeWidth={3} />
    <path d="M127 296a18 18 0 0112-10" stroke="#7A84A8" strokeWidth={5} strokeLinecap="round" fill="none" />
  </g>
)

const CELL = 40
const [LEFT, TOP] = [92, 178]
const GRID = [0, 1, 2, 3, 4]
  .map((i) => {
    const [x, y] = [LEFT + i * CELL, TOP + i * CELL]
    return `M${x} ${TOP - 22}V${TOP + 4 * CELL + 26}M${LEFT - 34} ${y}H${LEFT + 4 * CELL + 34}`
  })
  .join('')
const STONES = [
  { x: 1, y: 0, black: true },
  { x: 0, y: 1, black: true },
  { x: 1, y: 1, black: false },
  { x: 2, y: 1, black: true, n: 1 },
  { x: 1, y: 2, black: false, n: 2 },
  { x: 1, y: 3, black: true, n: 3 },
  { x: 2, y: 2, black: false, n: 4 },
  { x: 3, y: 2, black: true, n: 5 },
]

/** Учебник с лестницей на обложке. */
export function ManualCover({ hasBookmark }: { hasBookmark: boolean }) {
  return (
    <svg viewBox="0 0 300 400" aria-hidden="true">
      {hasBookmark && <path d="M206 -6h32v60h-32z" fill="var(--accent)" />}
      <path d="M26 40h256a6 6 0 016 6v336a6 6 0 01-6 6H26z" fill="var(--leaf)" />
      <path d="M34 384h250M282 48v334" stroke="var(--leaf-edge)" strokeWidth={3} />
      <path
        d="M34 18h238a8 8 0 018 8v346a8 8 0 01-8 8H34a20 20 0 01-20-20V38a20 20 0 0120-20z"
        fill="var(--cloth)"
      />
      <path d="M34 18h16v362H34a20 20 0 01-20-20V38a20 20 0 0120-20z" fill="var(--cloth2)" />
      <path d={GRID} stroke="var(--cloth-ink)" strokeWidth={3} opacity={0.5} />
      {STONES.map(({ x, y, black, n }) => {
        const [cx, cy] = [LEFT + x * CELL, TOP + y * CELL]
        return (
          <g key={`${x}${y}`}>
            <circle cx={cx} cy={cy} r={18.5} fill={black ? INK : SHELL} />
            {n && (
              <text x={cx} y={cy + 7.5} textAnchor="middle" fontSize={22} fill={black ? '#fff' : INK}>
                {n}
              </text>
            )}
          </g>
        )
      })}
    </svg>
  )
}
