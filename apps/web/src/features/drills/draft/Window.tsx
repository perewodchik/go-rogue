// Окно зала: бумажные створки, за ними солнце и тень бамбука.
const LEAVES: [x: number, y: number, turn: number, long: number][] = [
  [232, 52, 28, 54],
  [226, 58, 62, 46],
  [244, 92, 12, 60],
  [238, 98, 48, 50],
  [252, 138, 30, 56],
  [246, 146, 66, 44],
  [228, 60, 150, 42],
  [240, 102, 166, 50],
  [248, 146, 148, 46],
]

export const Window = ({ className }: { className?: string | undefined }) => (
  <svg className={className} viewBox="0 0 320 220" aria-hidden="true">
    <rect width={320} height={220} rx={6} fill="#6d4429" />
    <rect x={10} y={10} width={300} height={200} fill="#fff6df" />
    <circle cx={96} cy={84} r={42} fill="#f8cf86" />
    <path d="M10 176q70-42 150-16t150-22v72H10z" fill="#d5dfb4" />
    <g fill="#8fae7c">
      <path d="M222 10l9 0 24 200h-10z" />
      {LEAVES.map(([x, y, turn, long]) => (
        <path
          key={`${x} ${y} ${turn}`}
          d={`M0 0q${long / 2} -9 ${long} 0q-${long / 2} 9 -${long} 0z`}
          transform={`translate(${x} ${y}) rotate(${turn})`}
        />
      ))}
    </g>
    <path
      d="M85 10v200M235 10v200M10 60h300M10 110h300M10 160h300"
      stroke="#8a5a38"
      strokeWidth={3.5}
      opacity={0.85}
    />
    <path d="M160 6v208" stroke="#6d4429" strokeWidth={11} />
  </svg>
)
