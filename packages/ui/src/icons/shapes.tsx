// Рисунки значков. У каждого своя сетка и толщина линии, какими они были нарисованы.
import type { ReactNode } from 'react'

export interface Shape {
  /** Сторона квадрата, в котором нарисован значок. */
  box: 20 | 24 | 32 | 40
  /** Толщина линии. Без неё значок залит цветом текста. */
  line?: number
  body: ReactNode
}

const path = (d: string) => <path d={d} />
const solid = (d: string) => <path d={d} fill="currentColor" />
const dot = (cx: number, cy: number, r: number) => (
  <circle cx={cx} cy={cy} r={r} fill="currentColor" stroke="none" />
)
const drawn = (box: Shape['box'], line: number, ...parts: ReactNode[]): Shape => ({
  box,
  line,
  body: parts.map((part, i) => <g key={i}>{part}</g>),
})

/** Стрелки и ход по списку. */
const arrows = {
  leave: drawn(24, 3.2, path('M14 5l-7 7 7 7')),
  prev: drawn(20, 3, path('M12.5 4l-6 6 6 6')),
  next: drawn(20, 3, path('M7.5 4l6 6-6 6')),
  down: drawn(20, 3.4, path('M10 3v13M4 10l6 6 6-6')),
  forward: drawn(24, 3, path('M5 12h14M13 6l6 6-6 6')),
  stepBack: drawn(24, 3, path('M14.5 5.5L8 12l6.5 6.5')),
  stepForward: drawn(24, 3, path('M9.5 5.5L16 12l-6.5 6.5')),
  toStart: drawn(24, 3, path('M17.5 6L11.5 12l6 6M7 6v12')),
  toEnd: drawn(24, 3, path('M6.5 6l6 6-6 6M17 6v12')),
  play: drawn(24, 2.4, solid('M8 5.5l10.5 6.5L8 18.5z')),
  pause: drawn(24, 3.6, path('M8.5 6v12M15.5 6v12')),
  replay: drawn(24, 2.8, path('M19 12a7 7 0 11-2.3-5.2M19 4v4.5h-4.5')),
  again: drawn(32, 3, path('M26 16a10 10 0 11-3-7.1M26 4v6h-6')),
  undo: drawn(32, 3, path('M11 6l-6 6 6 6M5 12h13a8 8 0 010 14h-5')),
}

/** Разделы меню. */
const sections = {
  trail: drawn(
    40,
    3,
    dot(13, 31, 4.5),
    dot(21, 20, 4.5),
    dot(28, 8, 4.5),
    path('M12 30C2 24 14 20 21 20S36 14 27 8'),
  ),
  book: drawn(40, 3, path('M20 11C15 7 9 7 4 9v21c5-2 11-2 16 2 5-4 11-4 16-2V9c-5-2-11-2-16 2zM20 11v21')),
  drills: drawn(40, 3, dot(20, 20, 7.5), path('M20 5v30M5 20h30')),
  match: drawn(40, 3, dot(14, 20, 10), <circle cx={26} cy={20} r={9} />, path('M20 9a11 11 0 110 22')),
  studio: drawn(40, 3, path('M23 17L34 6M8 32c0-6 3-9 7-9s6 3 5 6c-1 4-6 5-12 3zM18 22l5 4')),
  dev: drawn(40, 3, path('M13 11l-8 9 8 9M27 11l8 9-8 9M23 8l-6 24')),
}

/** Виды шагов на тропе. */
const steps = {
  talk: { box: 40, body: [10, 20, 30].map((x) => <circle key={x} cx={x} cy={21} r={4.4} />) } as Shape,
  drill: drawn(40, 3, path('M20 4v32M4 20h32'), <circle cx={20} cy={20} r={8} fill="currentColor" />),
  position: {
    box: 40,
    body: (
      <>
        <circle cx={14} cy={20} r={11} />
        <circle cx={26} cy={20} r={11} fill="white" stroke="currentColor" strokeWidth={3} />
      </>
    ),
  } as Shape,
  page: drawn(40, 3, path('M20 11C15 7 10 7 5 9v21c5-2 10-2 15 2 5-4 10-4 15-2V9c-5-2-10-2-15 2zM20 11v21')),
  passed: drawn(20, 4, path('M4 11l4 4 8-9')),
}

/** Страница справочника. */
const reading = {
  numbers: drawn(24, 2.4, <circle cx={12} cy={12} r={8.5} />, path('M10.5 9.5l2-1.2v7.4')),
  tick: drawn(24, 3.4, path('M5.5 12.5l4.3 4.3L18.5 8')),
  lock: drawn(
    24,
    2.6,
    <rect x={5.5} y={11} width={13} height={8.5} rx={2} fill="currentColor" />,
    path('M8.5 11V8a3.5 3.5 0 017 0v3'),
  ),
  bookmark: { box: 24, body: path('M6.5 3h11v18L12 16.5 6.5 21z') } as Shape,
  lesson: drawn(
    24,
    2.4,
    path('M12 7C9.5 5 6.5 5 4 5.8v12c2.5-.8 5.5-.8 8 1.2 2.5-2 5.5-2 8-1.2v-12C17.5 5 14.5 5 12 7zM12 7v12'),
  ),
  problem: drawn(
    24,
    2.4,
    path('M12 3.5v17M3.5 12h17'),
    <circle cx={12} cy={12} r={4.2} fill="currentColor" />,
  ),
  /** Своя лиса: морда с ушами, а не знак Fox. */
  fox: drawn(
    24,
    2.2,
    path('M4 3.5l5 3.2h6l5-3.2 1 8.5-9 8.5L3 12z'),
    path('M3.4 11.6L9.5 14l2.5 6 2.5-6 6.1-2.4'),
    dot(8.8, 10.6, 1.2),
    dot(15.2, 10.6, 1.2),
  ),
  stones: drawn(
    24,
    2.4,
    <circle cx={8.5} cy={12} r={5} fill="currentColor" />,
    <circle cx={16} cy={12} r={5} />,
  ),
}

/** За столом и в аккаунте. */
const tools = {
  palette: {
    box: 24,
    body: path(
      'M12 3a9 9 0 100 18c1.6 0 2.2-1 1.8-2.2-.5-1.5.3-2.8 2-2.8H18a3 3 0 003-3c0-5.5-4-10-9-10zM7 13a1.6 1.6 0 110-3.2A1.6 1.6 0 017 13zm3-5a1.6 1.6 0 110-3.2A1.6 1.6 0 0110 8zm5 0a1.6 1.6 0 110-3.2A1.6 1.6 0 0115 8z',
    ),
  } as Shape,
  tea: drawn(
    32,
    2.6,
    path(
      'M5 13h17v6a7 7 0 01-7 7h-3a7 7 0 01-7-7zM22 15h2.5a3.5 3.5 0 010 7H21M10 8c0-2 2-2 2-4M16 8c0-2 2-2 2-4',
    ),
  ),
  sand: drawn(32, 2.6, path('M8 4h16M8 28h16M10 4c0 7 5 8 5 12s-5 5-5 12M22 4c0 7-5 8-5 12s5 5 5 12')),
  fan: drawn(32, 2.6, path('M16 26L3 13a18.5 18.5 0 0126 0zM16 26l-5-17M16 26l5-17')),
  link: drawn(
    24,
    2.6,
    path(
      'M10 14a4 4 0 005.7 0l3.1-3.1a4 4 0 00-5.7-5.7L12 6.3M14 10a4 4 0 00-5.7 0l-3.1 3.1a4 4 0 005.7 5.7L12 17.7',
    ),
  ),
  external: drawn(24, 2.6, path('M14 5h5v5M19 5l-8 8M17 14v4a1 1 0 01-1 1H6a1 1 0 01-1-1V8a1 1 0 011-1h4')),
  copied: drawn(24, 2.6, path('M5 12.5l4.5 4.5L19 7.5')),
}

/** Партия с человеком. */
const game = {
  chat: drawn(
    24,
    2.4,
    path('M4 7a3 3 0 013-3h10a3 3 0 013 3v6a3 3 0 01-3 3h-5l-4.5 4v-4H7a3 3 0 01-3-3zM8.5 8.5h7M8.5 12h4'),
  ),
  send: drawn(24, 2.4, path('M20.5 3.5L10.5 13.5M20.5 3.5L14 20.5l-3.5-7-7-3.5z')),
  settings: drawn(
    24,
    2.4,
    path('M4 7.5h8M18.5 7.5H20M4 16.5h1.5M12 16.5h8'),
    <circle cx={15.2} cy={7.5} r={2.8} />,
    <circle cx={8.8} cy={16.5} r={2.8} />,
  ),
  more: {
    box: 24,
    body: [5, 12, 19].map((x) => <circle key={x} cx={x} cy={12} r={2.3} fill="currentColor" stroke="none" />),
  } as Shape,
  resign: drawn(24, 2.4, path('M6 21V4M6 5c4-2.5 7 2.5 12 0v9c-5 2.5-8-2.5-12 0')),
  pass: drawn(24, 2.4, path('M4 12h10M10 7.5l4.5 4.5-4.5 4.5M19.5 5.5v13')),
  draw: drawn(24, 2.8, path('M5 9h14M5 15h14')),
  count: drawn(24, 2.4, path('M4.5 4.5h15v15h-15zM12 4.5v15M4.5 12h15')),
}

/** Окно разбора. */
const study = {
  branch: drawn(24, 2.4, dot(6, 6, 2.6), dot(6, 18, 2.6), dot(18, 12, 2.6), path('M6 6v12M6 7c0 4 5 5 10 5')),
  turns: drawn(
    24,
    2.4,
    <circle cx={12} cy={12} r={8} />,
    <path d="M12 4a8 8 0 010 16z" fill="currentColor" stroke="none" />,
  ),
  blackStone: drawn(24, 2.4, <circle cx={12} cy={12} r={8} fill="currentColor" />),
  whiteStone: drawn(24, 2.4, <circle cx={12} cy={12} r={8} />),
  letter: drawn(24, 2.6, path('M6 19l6-14 6 14M8.3 14h7.4')),
  target: drawn(24, 2.4, <circle cx={12} cy={12} r={8} />, dot(12, 12, 3)),
  trash: drawn(24, 2.4, path('M5 7h14M9.5 7V4.5h5V7M7 7l1 12.5h8L17 7M10.5 11v5M13.5 11v5')),
  copy: drawn(
    24,
    2.4,
    <rect x={9} y={9} width={11} height={11} rx={2.5} />,
    path('M5.5 15H5a1.5 1.5 0 01-1.5-1.5V5A1.5 1.5 0 015 3.5h8.5A1.5 1.5 0 0115 5v.5'),
  ),
  home: drawn(24, 2.4, path('M4 11.5L12 5l8 6.5M6.5 10v9h11v-9')),
  crop: drawn(24, 2.4, path('M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5')),
  fold: drawn(24, 2.8, path('M6 17h12')),
  dock: drawn(24, 2.4, <rect x={4} y={5} width={16} height={14} rx={2.5} />, path('M14 5v14')),
  download: drawn(24, 2.4, path('M12 4v11M7 10.5l5 5 5-5M5 20h14')),
}

/** Замечание. */
const feedback = {
  note: drawn(
    32,
    3,
    path(
      'M4 7.5A2.5 2.5 0 016.5 5h19A2.5 2.5 0 0128 7.5v12a2.5 2.5 0 01-2.5 2.5H15l-6.5 5.5V22h-2A2.5 2.5 0 014 19.5zM16 9.5v5M16 18v.1',
    ),
  ),
  camera: drawn(
    32,
    3,
    path(
      'M4 11.5A2.5 2.5 0 016.5 9H10l2-3.5h8L22 9h3.5a2.5 2.5 0 012.5 2.5v12a2.5 2.5 0 01-2.5 2.5h-19A2.5 2.5 0 014 23.5z',
    ),
    <circle cx={16} cy={17} r={4.5} />,
  ),
  enlarge: drawn(32, 3, path('M19 5h8v8M13 27H5v-8M27 5l-9 9M5 27l9-9')),
  plus: drawn(24, 3.2, path('M12 5v14M5 12h14')),
  person: drawn(24, 2.6, <circle cx={12} cy={8} r={4} />, path('M4.5 20c0-4 3-6.5 7.5-6.5s7.5 2.5 7.5 6.5')),
  close: drawn(32, 3, path('M8 8l16 16M24 8L8 24')),
  save: drawn(32, 3, path('M16 5v15M9.5 14l6.5 6.5 6.5-6.5M5 27h22')),
  done: drawn(32, 3, path('M7 17l6 6 12-14')),
}

export const shapes = {
  ...arrows,
  ...sections,
  ...steps,
  ...reading,
  ...tools,
  ...game,
  ...study,
  ...feedback,
}

const names = <Group extends Partial<typeof shapes>>(group: Group) => Object.keys(group) as (keyof Group)[]
/** Для каталога: какие значки рядом по смыслу. */
export const iconGroups: Record<string, readonly (keyof typeof shapes)[]> = {
  'Стрелки и ход по списку': names(arrows),
  'Разделы меню': names(sections),
  'Шаги тропы': names(steps),
  'Страница справочника': names(reading),
  'За столом и в аккаунте': names(tools),
  'Партия с человеком': names(game),
  'Окно разбора': names(study),
  Замечание: names(feedback),
}
