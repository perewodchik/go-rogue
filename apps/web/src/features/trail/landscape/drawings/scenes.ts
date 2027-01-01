// Сценки у веток.
import {
  type Art,
  circle,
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
import { brokenFence } from './broken-fence.ts'
import { goban } from './goban.ts'
import {
  anchor,
  bell,
  bookshelf,
  buoy,
  cairn,
  clock,
  compass,
  ema,
  fan,
  incense,
  kettle,
  screen,
  scrolls,
  snowLantern,
  stumpGoban,
  toro,
  tsukubai,
} from './temple.ts'
import { lantern, bowl, cup, cushion, pot, signpost, table } from './things.ts'
import { bike, crate, crateBox, spool, vases } from './town.ts'

const lanterns = () =>
  rect(-58, -124, 9, 124, WOOD.dark, 3) +
  rect(49, -124, 9, 124, WOOD.dark, 3) +
  rect(-70, -130, 140, 10, WOOD.middle, 4) +
  place(-26, -62, 0.95, lantern()) +
  place(26, -62, 0.95, lantern()) +
  shade(130, 10)

/** Каждая про то, что на ветке делают. Место примерно 130 на 120. */
export const scenes: Record<string, () => Art> = {
  bowls: () =>
    place(-30, 0, 1, bowl(INK, '#3A4160')) +
    place(32, 4, 1, bowl(WHITE, '#E3DAC6')) +
    ellipse(-2, 8, 7, 4.5, INK) +
    ellipse(12, 12, 7, 4.5, WHITE),
  // Партия доиграна: слева земля чёрных, справа белых, пленные рядом в чаше.
  count: () =>
    goban([
      [0, 1, 0],
      [2, 1, 0],
      [4, 1, 1],
      [6, 1, 1],
      [1, 3, 0],
      [2, 4, 0],
      [4, 4, 1],
      [5, 3, 1],
      [0, 5, 0],
      [2, 6, 0],
      [4, 6, 1],
      [6, 5, 1],
    ]) + place(74, 6, 0.8, bowl(INK, '#3A4160')),
  tea: () => table(140, 42) + place(-34, -47, 1, pot()) + place(8, -47, 1, cup()) + place(34, -45, 1, cup()),
  eyes: () => lanterns(),
  sit: () => place(-68, 2, 0.82, cushion('#D9593B')) + goban() + place(72, 4, 0.82, cushion('#3F5C9A')),
  hole: brokenFence,
  rest: () =>
    table(120, 34) +
    place(0, -39, 1.15, pot('#A9553C', '#84402D')) +
    stroke('M-10-92q-8-10 0-18t0-18M12-96q-8-10 0-18t0-16', '#fff', 4, 'opacity=".55"'),
  ladder: () =>
    shade(96, 14) +
    stroke('M-30 0L-4-128M18 0L30-128', WOOD.dark, 8) +
    repeat(6, (i) => stroke(`M${-27 + i * 4.2} ${-14 - i * 20}H${19 + i * 2}`, WOOD.light, 6)) +
    place(58, 4, 0.72, crate('#E08A4A', '#EFA868')),
  net: () =>
    shade(120, 14) +
    rect(-52, -118, 8, 118, WOOD.dark, 3) +
    rect(46, -118, 8, 118, WOOD.dark, 3) +
    rect(-58, -122, 118, 8, WOOD.middle, 3) +
    fill('M-44-114H46Q40-34 2-26-36-34-44-114Z', '#F6E9CC', 'opacity=".35"') +
    repeat(6, (i) => stroke(`M${-40 + i * 16}-114Q${-34 + i * 13}-60 ${-18 + i * 7}-32`, '#7C93A0', 2.4)) +
    repeat(4, (i) =>
      stroke(
        `M${-42 + i * 3} ${-98 + i * 18}Q0 ${-84 + i * 18} ${44 - i * 3} ${-98 + i * 18}`,
        '#7C93A0',
        2.4,
      ),
    ),
  // Корзина на палочке, под ней камень-приманка: отдать и тут же забрать.
  trap: () =>
    shade(124, 14) +
    `<g transform="rotate(33 -47 -42)">${
      fill('M-50-66Q-44-104 2-110 44-112 56-84L60-62-46-40Z', WOOD.middle) +
      fill('M2-110Q44-112 56-84L60-62 14-53Q24-90 2-110Z', WOOD.dark, 'opacity=".45"') +
      repeat(3, (i) =>
        stroke(
          `M${-49 + i * 3} ${-58 - i * 15}Q4 ${-72 - i * 15} ${58 - i * 5} ${-76 - i * 10}`,
          WOOD.light,
          4,
        ),
      ) +
      stroke('M-47-42L60-63', WOOD.deep, 8)
    }</g>` +
    stroke('M-44-40L-40 0', WOOD.light, 6) +
    stroke('M-41-4Q-56 6-70-2', '#F6E9CC', 3) +
    ellipse(-10, -6, 14, 8, INK) +
    ellipse(-14, -9, 5, 2.2, WHITE, 'opacity=".35"'),
  bike,
  post: signpost,
  pots: () =>
    shade(140, 14) +
    rect(-64, -58, 128, 8, WOOD.light, 2) +
    rect(-64, -10, 128, 10, WOOD.middle, 2) +
    rect(-64, -58, 8, 58, WOOD.dark) +
    rect(56, -58, 8, 58, WOOD.dark) +
    place(0, -58, 0.86, vases()) +
    place(-26, -10, 0.52, vases()) +
    place(34, -10, 0.4, vases()),
  // Два фонаря: оба горят, глаз два.
  masks: () => lanterns(),
  tiles: () => {
    const q = (x: number, y: number, f: string) =>
      rect(x, y - 24, 24, 24, f, 4) + rect(x + 17, y - 24, 7, 24, '#0002', 3)
    return (
      shade(140, 14) +
      q(-68, 0, '#D66A5C') +
      q(-42, 0, '#D66A5C') +
      q(-16, 0, '#D66A5C') +
      q(-42, -26, '#D66A5C') +
      q(18, 0, '#4F8A8B') +
      q(44, 0, '#4F8A8B') +
      q(18, -26, '#4F8A8B') +
      q(44, -26, '#4F8A8B') +
      q(-10, -52, '#E0A93F') +
      q(16, -52, '#E0A93F') +
      q(-68, -26, '#E0A93F')
    )
  },
  scales: () =>
    shade(90, 14) +
    fill('M-26 0H26L16-12H-16Z', WOOD.dark) +
    rect(-4, -104, 8, 96, WOOD.middle, 3) +
    stroke('M-52-88L52-100', WOOD.dark, 6) +
    circle(0, -96, 7, WOOD.deep) +
    stroke('M-52-88L-72-46M-52-88L-32-46M52-100L32-58M52-100L72-58', '#8A7A78', 2.4) +
    fill('M-76-46H-28Q-34-28-52-28T-76-46Z', '#C9A24E') +
    fill('M28-58H76Q70-40 52-40T28-58Z', '#C9A24E') +
    ellipse(-52, -50, 9, 6, INK) +
    ellipse(44, -62, 9, 6, WHITE) +
    ellipse(58, -61, 9, 6, WHITE),
  board: () => place(0, 0, 1, crateBox()) + place(0, -26, 0.86, goban()),
  tent: () =>
    shade(170, 18) +
    rect(-62, -96, 7, 96, WOOD.dark) +
    rect(55, -96, 7, 96, WOOD.dark) +
    fill('M-84-84L0-138L84-84Z', '#D66A5C') +
    fill('M0-138L84-84H22Z', '#B24F45') +
    fill('M-28-84L0-138L22-84Z', '#F6E9CC') +
    place(0, 0, 0.8, goban()),
  spools: () =>
    shade(120, 14) +
    place(-36, 0, 1, spool('#C73A5E', '#9E2847')) +
    place(0, 4, 1, spool('#E0A93F', '#BB8425')) +
    place(36, 0, 1, spool('#3E8F92', '#2C6E72')) +
    place(-18, -44, 1, spool('#7B5A78', '#5E4260')) +
    place(20, -42, 1, spool('#D98A9C', '#B96A7E')),
  toro,
  tsukubai,
  bell,
  cairn,
  ema,
  scrolls,
  stumpGoban,
  incense,
  anchor,
  buoy,
  compass,
  kettle,
  snowLantern,
  bookshelf,
  clock,
  screen,
  fan,
}
