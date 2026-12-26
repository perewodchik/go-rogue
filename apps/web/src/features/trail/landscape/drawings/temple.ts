// Предметы у веток для храма, порта, горной школы, салона и верхнего зала.
import {
  type Art,
  circle,
  CREAM,
  each,
  ellipse,
  fill,
  INK,
  place,
  rect,
  repeat,
  shade,
  stroke,
  WHITE,
  WOOD,
} from './brush.ts'
import { goban } from './goban.ts'
import { cloud } from './greenery.ts'
import { bowl } from './things.ts'

export const STONE = { light: '#C8C7BE', middle: '#ABA99F', dark: '#8A8980', deep: '#6E6D66' }
export const BAMBOO = { light: '#8CC49B', middle: '#5D9E73', dark: '#427A56', ring: '#B5DFBE' }
export const SLATE = { light: '#566E8A', middle: '#415772', dark: '#2D3F56' }
export const BRONZE = { light: '#6B877B', middle: '#516B60', dark: '#3B5047' }

export const toro = (): Art =>
  shade(96, 14) +
  rect(-30, -12, 60, 12, STONE.middle, 3) +
  rect(8, -12, 22, 12, STONE.dark, 3) +
  fill('M-16-12L-12-56H12L16-12Z', STONE.light) +
  fill('M2-12L4-56H12L16-12Z', STONE.middle) +
  rect(-22, -62, 44, 7, STONE.middle, 2) +
  rect(-17, -92, 34, 30, STONE.light, 2) +
  rect(5, -92, 12, 30, STONE.middle, 2) +
  rect(-9, -86, 18, 18, '#F9E3A8', 2) +
  fill('M-38-90Q0-118 38-90Z', STONE.middle) +
  fill('M4-106Q22-100 38-90H4Z', STONE.dark) +
  circle(0, -112, 6, STONE.light) +
  cloud(-18, -96, 26, 10, '#78A473', 2)

export const tsukubai = (): Art =>
  shade(128, 16) +
  ellipse(-36, -6, 18, 10, STONE.dark) +
  ellipse(38, -4, 15, 9, STONE.middle) +
  fill('M-34-40H26L20-4H-28Z', STONE.middle) +
  fill('M4-40H26L20-4H2Z', STONE.dark) +
  ellipse(-4, -40, 30, 10, STONE.light) +
  ellipse(-4, -40, 22, 6.5, '#7FB6C8') +
  rect(30, -96, 9, 94, BAMBOO.dark, 3) +
  rect(29, -64, 11, 3, BAMBOO.ring, 1) +
  stroke('M32-76L-2-54', BAMBOO.middle, 8) +
  stroke('M-4-52v12', '#D5EDF0', 3.5) +
  stroke('M-26-45L18-37', WOOD.light, 3) +
  rect(-14, -48, 10, 7, WOOD.middle, 2)

export const bell = (): Art =>
  shade(136, 16) +
  rect(-54, -108, 9, 108, WOOD.dark, 2) +
  rect(45, -108, 9, 108, WOOD.deep, 2) +
  rect(-58, -104, 116, 8, WOOD.middle, 2) +
  fill('M-70-104L-44-130H44L70-104Z', SLATE.middle) +
  fill('M14-130H44L70-104H24Z', SLATE.dark) +
  rect(-46, -134, 92, 6, SLATE.dark, 3) +
  rect(-4, -96, 8, 14, WOOD.deep) +
  fill('M-22-82Q-24-40-28-32H28Q24-40 22-82Q0-90-22-82Z', BRONZE.middle) +
  fill('M6-84Q22-82 22-82Q24-40 28-32H8Z', BRONZE.dark) +
  rect(-25, -56, 50, 4, BRONZE.light) +
  stroke('M24-54H62', WOOD.light, 6) +
  stroke('M42-96L36-54M54-96L56-54', WOOD.dark, 2)

export const cairn = (): Art =>
  ellipse(0, -4, 68, 18, '#E5DFD2') +
  `<ellipse cx="0" cy="-5" rx="54" ry="12" fill="none" stroke="#CEC6B6" stroke-width="2"/>` +
  `<ellipse cx="0" cy="-5" rx="38" ry="8" fill="none" stroke="#CEC6B6" stroke-width="2"/>` +
  ellipse(-16, -12, 26, 11, STONE.dark) +
  ellipse(-18, -26, 20, 9, STONE.middle) +
  ellipse(-16, -38, 14, 7, STONE.light) +
  ellipse(-15, -48, 9, 5, STONE.middle) +
  ellipse(28, -10, 18, 8, STONE.middle) +
  ellipse(27, -20, 12, 6, STONE.light)

export const ema = (): Art =>
  shade(126, 14) +
  rect(-52, -112, 8, 112, WOOD.dark, 2) +
  rect(44, -112, 8, 112, WOOD.deep, 2) +
  fill('M-64-108L0-126L64-108Z', SLATE.middle) +
  fill('M0-126L64-108H12Z', SLATE.dark) +
  rect(-50, -86, 100, 5, WOOD.middle, 2) +
  rect(-50, -48, 100, 5, WOOD.middle, 2) +
  repeat(
    3,
    (i, x = -32 + i * 32) =>
      stroke(`M${x}-84v6M${x}-46v6`, '#D9593B', 2) +
      fill(`M${x - 11}-74L${x}-80L${x + 11}-74V-58H${x - 11}Z`, WOOD.light) +
      fill(`M${x - 11}-36L${x}-42L${x + 11}-36V-20H${x - 11}Z`, i % 2 ? CREAM : WOOD.light) +
      stroke(`M${x - 5}-66h10M${x - 4}-28h8`, WOOD.deep, 2),
  )

const RIBBONS: [number, number, string][] = [
  [-22, -24, '#D9593B'],
  [12, -24, '#4F8A8B'],
  [-4, -50, '#C99B3B'],
]

export const scrolls = (): Art =>
  shade(124, 14) +
  rect(-54, -18, 108, 10, WOOD.deep, 3) +
  rect(-46, -8, 10, 8, WOOD.deep) +
  rect(36, -8, 10, 8, WOOD.deep) +
  rect(-48, -56, 8, 42, WOOD.dark, 2) +
  rect(40, -56, 8, 42, WOOD.deep, 2) +
  rect(-52, -44, 104, 6, WOOD.middle, 2) +
  each(
    RIBBONS,
    ([x, y, ribbon]) =>
      rect(x - 24, y - 12, 48, 12, CREAM, 5) +
      rect(x + 10, y - 12, 14, 12, '#E6D8B8', 5) +
      rect(x - 3, y - 12, 6, 12, ribbon) +
      circle(x - 24, y - 6, 4, WOOD.dark) +
      circle(x + 24, y - 6, 4, WOOD.deep),
  )

export const stumpGoban = (): Art =>
  shade(156, 16) +
  fill('M-76-22H-48L-44 0H-80Z', WOOD.dark) +
  ellipse(-62, -22, 15, 5.5, WOOD.light) +
  fill('M48-20H76L80 0H44Z', WOOD.deep) +
  ellipse(62, -20, 15, 5.5, WOOD.middle) +
  rect(-26, -18, 52, 18, STONE.middle, 3) +
  place(0, -16, 0.84, goban()) +
  place(38, -2, 0.68, bowl(INK, '#3A4160'))

export const incense = (): Art =>
  shade(96, 14) +
  rect(-32, -14, 64, 14, STONE.middle, 3) +
  rect(10, -14, 22, 14, STONE.dark, 3) +
  rect(-18, -26, 7, 14, BRONZE.dark, 2) +
  rect(11, -26, 7, 14, BRONZE.dark, 2) +
  ellipse(0, -44, 28, 20, BRONZE.middle) +
  fill('M6-63a28 20 0 010 38Q24-30 24-44T6-63Z', BRONZE.dark) +
  rect(-22, -66, 44, 7, BRONZE.light, 3) +
  fill('M-14-66Q0-82 14-66Z', BRONZE.dark) +
  circle(0, -76, 4.5, '#D8B46A') +
  stroke('M-4-86q-8-10 0-20t0-18M8-84q7-9 0-17t0-15', '#FFFFFF', 3.5, 'opacity=".5"')

export const anchor = (): Art =>
  shade(122, 15) +
  fill('M20-58H48L52 0H16Z', WOOD.dark) +
  fill('M36-58H48L52 0H34Z', WOOD.deep) +
  ellipse(34, -58, 16, 5.5, WOOD.light) +
  repeat(3, (i) => ellipse(34, -18 - i * 9, 18, 5, i % 2 ? '#C8A168' : '#DEC08A')) +
  stroke('M-18-92v68M-34-74H-2', '#47596E', 8) +
  `<circle cx="-18" cy="-100" r="8" fill="none" stroke="#47596E" stroke-width="5"/>` +
  stroke('M-46-40Q-18-10 10-40', '#354558', 8) +
  fill('M-52-46L-40-44-44-32ZM16-46L4-44 8-32Z', '#354558')

export const buoy = (): Art =>
  shade(108, 14) +
  rect(-14, -116, 22, 116, WOOD.dark, 3) +
  rect(0, -116, 8, 116, WOOD.deep, 3) +
  ellipse(-3, -116, 11, 4, WOOD.light) +
  circle(6, -56, 34, '#D9593B') +
  circle(6, -56, 17, '#8FC3D2') +
  rect(-6, -90, 24, 14, WHITE, 2) +
  rect(-6, -36, 24, 14, WHITE, 2) +
  rect(-28, -68, 14, 24, WHITE, 2) +
  rect(26, -68, 14, 24, WHITE, 2) +
  circle(6, -56, 16, WOOD.dark)

export const compass = (): Art =>
  shade(120, 15) +
  rect(-48, -42, 96, 42, WOOD.middle, 4) +
  rect(20, -42, 28, 42, WOOD.dark, 4) +
  rect(-48, -24, 96, 5, '#C9A24E') +
  rect(-6, -28, 12, 13, '#E0B95C', 2) +
  fill('M-36-42L-26-54H28L38-42Z', CREAM) +
  circle(8, -50, 13, '#C9A24E') +
  circle(8, -50, 9, WHITE) +
  fill('M8-58L11-50 8-42 5-50Z', '#D9593B')

export const kettle = (): Art =>
  shade(124, 15) +
  rect(-52, -14, 104, 14, STONE.middle, 3) +
  rect(18, -14, 34, 14, STONE.dark, 3) +
  ellipse(0, -14, 34, 7, '#5B3E36') +
  ellipse(-6, -13, 18, 4, '#E67E45') +
  ellipse(8, -14, 12, 3, '#F4C158') +
  stroke('M0-108v40', WOOD.deep, 3) +
  stroke('M-16-54q0-18 16-18t16 18', '#2B3142', 4) +
  ellipse(0, -40, 22, 16, '#3A4256') +
  stroke('M18-42q12-2 14-12', '#3A4256', 5) +
  circle(0, -56, 4, '#2B3142') +
  stroke('M28-62q-6-10 0-18t0-14', '#FFFFFF', 3, 'opacity=".55"')

export const snowLantern = (): Art =>
  shade(96, 14) +
  ellipse(0, -4, 36, 9, '#F4F2FF') +
  rect(-8, -86, 16, 84, WOOD.dark, 2) +
  rect(2, -86, 6, 84, WOOD.deep, 2) +
  rect(-20, -114, 40, 30, WOOD.middle, 3) +
  rect(-12, -108, 24, 18, '#F9E3A8', 2) +
  fill('M-34-112L0-134L34-112Z', SLATE.dark) +
  fill('M-28-114Q0-136 28-114Q12-108 0-112T-28-114Z', '#F4F2FF')

export const bookshelf = (): Art =>
  shade(126, 14) +
  rect(-54, -30, 108, 9, WOOD.middle, 2) +
  rect(-46, -22, 9, 22, WOOD.dark) +
  rect(37, -22, 9, 22, WOOD.deep) +
  rect(-44, -42, 40, 12, '#4C5C9A', 2) +
  rect(-42, -53, 36, 11, '#B4432B', 2) +
  rect(-40, -63, 34, 10, '#4F8A8B', 2) +
  rect(6, -42, 38, 12, '#8F694D', 2) +
  rect(8, -53, 34, 11, '#C99B3B', 2) +
  fill('M10-53H40L44-61H14Z', CREAM)

export const clock = (): Art =>
  shade(128, 14) +
  rect(-56, -20, 112, 8, WOOD.middle, 2) +
  rect(-48, -12, 9, 12, WOOD.dark) +
  rect(39, -12, 9, 12, WOOD.deep) +
  rect(-44, -64, 72, 44, WOOD.dark, 5) +
  rect(14, -64, 14, 44, WOOD.deep, 5) +
  rect(-32, -70, 14, 6, '#E0A93F', 2) +
  rect(-2, -68, 14, 4, '#C99B3B', 2) +
  circle(-24, -42, 14, WHITE) +
  circle(6, -42, 14, WHITE) +
  stroke('M-24-42v-9M-24-42l6 4M6-42v-9M6-42l-5 5', INK, 2.2) +
  fill('M26-20L34-30H54L46-20Z', CREAM)

export const screen = (): Art =>
  shade(152, 16) +
  fill('M-64-116L-8-124V-16L-64-8Z', WOOD.deep) +
  fill('M-58-110L-14-117V-23L-58-15Z', '#EAD7A7') +
  fill('M-8-124L52-114V-6L-8-16Z', '#52382B') +
  fill('M-2-117L46-109V-13L-2-22Z', '#DEC896') +
  cloud(-34, -64, 34, 18, '#5D856E', 2, true) +
  cloud(20, -74, 36, 20, '#4E755F', 4, true) +
  stroke('M-40-26L-28-64M12-22L22-74', WOOD.dark, 4) +
  place(8, 2, 0.78, goban())

export const fan = (): Art =>
  shade(122, 14) +
  rect(-50, -48, 54, 46, '#7D384C', 4) +
  rect(-14, -48, 18, 46, '#5C2637', 4) +
  rect(-50, -28, 54, 5, '#D8B46A') +
  fill('M-2-6L32-52A46 46 0 0156-10Z', CREAM) +
  fill('M-2-6L8-19A16 16 0 0116-8Z', WOOD.dark) +
  circle(32, -26, 9, '#D9593B')
