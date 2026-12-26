// Крупные фоновые сцены и бамбуковый задник для Бамбукового храма и старших районов.
import type { Backdrop } from './backdrops.ts'
import { type Art, ellipse, fill, place, rect, repeat, round, shade, stroke, WHITE, WOOD } from './brush.ts'
import { goban } from './goban.ts'
import { bush, cloud } from './greenery.ts'
import type { LargeScene } from './large-scene.ts'
import { BAMBOO, bell, SLATE, STONE, toro } from './temple.ts'
import { cushion } from './things.ts'

/** Стебель бамбука с коленцами и листьями. */
export const bambooStalk = (h = 180, lean = 0): Art => {
  const joints = Math.max(3, Math.round(h / 42))
  const step = h / joints
  return repeat(joints, (i) => {
    const [y0, y1] = [-i * step, -(i + 1) * step]
    const [x0, x1] = [round((lean * i) / joints), round((lean * (i + 1)) / joints)]
    const side = i % 2 ? 1 : -1
    const leaves =
      i < 1
        ? ''
        : fill(
            `M${x1} ${round(y1 + 4)}Q${x1 + side * 22} ${round(y1 - 10)} ${x1 + side * 36} ${round(y1 + 2)}Q${x1 + side * 18} ${round(y1 + 10)} ${x1} ${round(y1 + 4)}Z`,
            BAMBOO.light,
          ) +
          fill(
            `M${x1} ${round(y1 + 6)}Q${x1 + side * 18} ${round(y1 + 14)} ${x1 + side * 28} ${round(y1 + 22)}Q${x1 + side * 12} ${round(y1 + 18)} ${x1} ${round(y1 + 6)}Z`,
            BAMBOO.middle,
          )
    return (
      stroke(`M${x0} ${round(y0)}L${x1} ${round(y1 + 2)}`, BAMBOO.middle, 8) +
      stroke(`M${x0 + 2} ${round(y0)}L${x1 + 2} ${round(y1 + 2)}`, BAMBOO.dark, 3) +
      rect(x1 - 5, y1, 10, 3, BAMBOO.ring, 1) +
      leaves
    )
  })
}

export const bambooRidge: Backdrop = (x0, x1, base, k) => {
  const w = Math.abs(x1 - x0)
  const s = Math.sign(x1 - x0)
  if (w < 80) return ''
  let stalks = ''
  for (let u = 38, i = 0; u < w - 34; u += 46 + ((i * 19 + k * 7) % 28), i++) {
    const x = x0 + s * u
    const h = 126 + ((i * 29 + k * 13) % 58)
    const lean = (((i + k) % 3) - 1) * 9
    stalks += place(x, base(x) + 6, 0.9, bambooStalk(h, lean))
  }
  return stalks
}

export const templeLargeScenes = {
  bambooGrove: {
    w: 320,
    h: 230,
    draw: () =>
      shade(260, 26) +
      place(-108, -4, 0.95, bambooStalk(196, -12)) +
      place(-76, 0, 1, bambooStalk(224, -4)) +
      place(-42, -6, 0.88, bambooStalk(178, 8)) +
      place(58, -4, 1, bambooStalk(214, 10)) +
      place(94, 2, 0.9, bambooStalk(184, 16)) +
      place(0, 4, 0.92, toro()) +
      place(-124, 6, 0.75, bush(84, 2)),
  },
  bellTower: {
    w: 300,
    h: 220,
    draw: () =>
      shade(250, 26) +
      rect(-106, -24, 212, 24, STONE.middle, 4) +
      rect(44, -24, 62, 24, STONE.dark, 4) +
      rect(-34, -24, 68, 8, STONE.light) +
      rect(-30, -16, 60, 8, STONE.middle) +
      place(0, -24, 1.32, bell()) +
      place(-126, 2, 0.85, bambooStalk(168, -8)),
  },
  rockGarden: {
    w: 360,
    h: 150,
    draw: () =>
      ellipse(0, -18, 164, 42, '#EAE4D7') +
      `<ellipse cx="-34" cy="-20" rx="68" ry="18" fill="none" stroke="#D4CCB9" stroke-width="2.5"/>` +
      `<ellipse cx="52" cy="-16" rx="52" ry="14" fill="none" stroke="#D4CCB9" stroke-width="2.5"/>` +
      fill('M-84-16Q-62-64-32-52T-4-16Z', STONE.middle) +
      fill('M-46-54Q-24-46-4-16H-34Z', STONE.dark) +
      cloud(-54, -18, 42, 14, '#78A473', 3) +
      fill('M28-14Q46-46 72-36T92-14Z', STONE.light) +
      place(126, -8, 0.78, toro()),
  },
  teaArbor: {
    w: 330,
    h: 210,
    draw: () =>
      shade(270, 26) +
      rect(-112, -18, 224, 18, WOOD.dark, 3) +
      rect(-98, -24, 196, 7, '#B9C48A', 2) +
      rect(-96, -138, 10, 120, WOOD.dark) +
      rect(86, -138, 10, 120, WOOD.deep) +
      fill('M-132-134L-78-184H78L132-134Z', SLATE.middle) +
      fill('M24-184H78L132-134H42Z', SLATE.dark) +
      rect(-82, -190, 164, 8, SLATE.dark, 4) +
      place(0, -24, 0.92, goban()) +
      place(-64, -22, 0.8, cushion('#D9593B')) +
      place(64, -22, 0.8, cushion('#3F5C9A')),
  },
  lighthouse: {
    w: 260,
    h: 230,
    draw: () =>
      shade(200, 22) +
      ellipse(0, -8, 86, 18, STONE.dark) +
      fill('M-34-14L-22-164H22L34-14Z', WHITE) +
      fill('M6-14L10-164H22L34-14Z', '#DDD6C6') +
      fill('M-30-64L-27-100H27L30-64ZM-25-126L-23-154H23L25-126Z', '#D9593B') +
      rect(-28, -170, 56, 8, SLATE.dark, 3) +
      rect(-18, -194, 36, 24, '#F9E3A8', 2) +
      fill('M-26-194L0-214L26-194Z', '#D9593B'),
  },
  studyHall: {
    w: 340,
    h: 210,
    draw: () =>
      shade(280, 24) +
      rect(-114, -124, 228, 124, '#F2ECE1', 3) +
      rect(68, -124, 46, 124, '#DDD5C7', 3) +
      repeat(
        3,
        (i) => rect(-86 + i * 64, -92, 44, 58, WOOD.dark, 2) + rect(-82 + i * 64, -88, 36, 50, '#F9E3A8'),
      ) +
      fill('M-136-120L-92-168H92L136-120Z', SLATE.dark) +
      fill('M-126-122Q0-134 126-122L92-168H-92Z', '#F4F2FF'),
  },
} satisfies Record<string, LargeScene>
