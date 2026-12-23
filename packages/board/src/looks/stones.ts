import type { Color } from '@tropa/go'

/** Материал камня. Тень и блик окна добавляются сами. */
export interface StoneMatter {
  base: string
  gloss?: number
  /** Размытость блика. */
  rough?: number
  /** Линии раковины и их цвет. */
  shell?: number
  line?: string
  /** Зерно сланца. */
  grain?: number
  /** Просвет цвета glowColor. */
  glow?: number
  glowColor?: string
  /** Мягкий свет сквозь край. */
  edgeLight?: number
}
type Pen = CanvasRenderingContext2D

export interface StoneLook {
  id: string
  name: string
  note: string
  B?: StoneMatter
  W?: StoneMatter
  /** Свой рисунок вместо материала. Ноль координат в середине камня. */
  draw?(pen: Pen, color: Color, radius: number): void
}

const FLAT = {
  B: { face: '#2A2F45', rim: '#1B1F31', shine: '#525A78' },
  W: { face: '#FFFDF6', rim: '#E4DDCE', shine: '#FFFFFF' },
}
function drawFlat(pen: Pen, color: Color, r: number): void {
  const { face, rim, shine } = FLAT[color]
  const disc = (x: number, y: number, radius: number, fill: string) => {
    pen.fillStyle = fill
    pen.beginPath()
    pen.arc(x, y, radius, 0, 7)
    pen.fill()
  }
  disc(0, 0, r, rim)
  pen.save()
  pen.beginPath()
  pen.arc(0, 0, r, 0, 7)
  pen.clip()
  disc(-r * 0.12, -r * 0.16, r * 0.96, face)
  pen.restore()
  pen.fillStyle = shine
  pen.beginPath()
  pen.ellipse(-r * 0.38, -r * 0.44, r * 0.26, r * 0.15, -0.7, 0, 7)
  pen.fill()
}

export const stoneLooks: readonly StoneLook[] = [
  {
    id: 'shell',
    name: 'Сланец и раковина',
    note: 'Матовый чёрный, белый с линиями',
    B: { base: '#24262D', gloss: 0.3, rough: 0.5, grain: 0.12 },
    W: { base: '#FBF7EE', line: '#C4B08C', gloss: 0.75, rough: 0.1, shell: 1, edgeLight: 1 },
  },
  {
    id: 'yunzi',
    name: 'Юньцзы',
    note: 'Чёрный на просвет зеленоватый',
    B: { base: '#1C2524', gloss: 0.5, rough: 0.2, glow: 0.3, glowColor: '#2F7A62' },
    W: { base: '#F6F4E6', gloss: 0.45, rough: 0.3, glow: 0.35, glowColor: '#DDE6C8', edgeLight: 1 },
  },
  {
    id: 'jade',
    name: 'Нефрит',
    note: 'Тёмная зелень и молоко',
    B: { base: '#1F6B55', gloss: 0.9, rough: 0.08, glow: 0.5, glowColor: '#58B592', edgeLight: 0.5 },
    W: { base: '#EFF8F1', gloss: 0.9, rough: 0.08, glow: 0.5, glowColor: '#BFE0CE', edgeLight: 1 },
  },
  {
    id: 'candy',
    name: 'Слива и рис',
    note: 'Мягкие цветные камни',
    B: { base: '#7E3A73', gloss: 0.85, rough: 0.1, glow: 0.45, glowColor: '#C770A8', edgeLight: 0.5 },
    W: { base: '#FFF2DA', gloss: 0.85, rough: 0.1, glow: 0.4, glowColor: '#FFD9A0', edgeLight: 1 },
  },
  { id: 'flat', name: 'Плоские', note: 'Без объёма, как рисунки на тропе', draw: drawFlat },
]

export const findStones = (id?: string): StoneLook =>
  stoneLooks.find((look) => look.id === id) ?? stoneLooks[0]!
