// Постройки и поля у станции.
import { type Art, circle, each, ellipse, fill, place, rect, repeat, shade, stroke, WOOD } from './brush.ts'
import { basket } from './things.ts'

export const house = (): Art => {
  const roof = '#445E8E'
  const eave = '#2E426E'
  const cloth = '#2B3E6E'
  const wall = '#E0B98A'
  let s =
    shade(250, 26, 8) +
    rect(-94, -92, 188, 92, wall) +
    rect(-94, -36, 188, 36, '#A9774F') +
    repeat(14, (i) => rect(-94 + i * 13.6, -36, 1.6, 36, WOOD.dark))
  s += rect(6, -74, 54, 74, '#5E4335') + rect(6, -74, 54, 24, wall)
  s +=
    repeat(4, (i) =>
      fill(`M${5 + i * 14.2}-74h13.200v${26 + (i % 2) * 3}h-13.200z`, i % 2 ? cloth : '#34497F'),
    ) +
    rect(-68, -76, 46, 34, WOOD.dark, 2) +
    rect(-64, -72, 38, 26, '#F6D27A') +
    rect(-46, -72, 2, 26, WOOD.dark) +
    each([-94, -10, 62, 86], (x) => rect(x, -92, 8, 92, WOOD.dark)) +
    rect(-94, -92, 188, 6, WOOD.dark)
  s +=
    fill('M-126-86L-100-118H100L126-86Z', roof) +
    fill('M20-118H100L126-86H34Z', '#0001') +
    fill('M-126-86H126V-79H-126Z', eave) +
    rect(-72, -130, 144, 12, WOOD.middle) +
    rect(-72, -130, 144, 4, WOOD.dark) +
    fill('M-104-128L-70-184H70L104-128Z', roof) +
    fill('M18-184H70L104-128H34Z', '#0000001a') +
    fill('M-104-128H104V-121H-104Z', eave) +
    rect(-76, -192, 152, 10, eave, 4) +
    rect(-82, -196, 12, 16, eave, 4) +
    rect(70, -196, 12, 16, eave, 4)
  return s
}
export const hut = (): Art => place(0, 0, 0.74, house())

// ---- чайное поле: ряды кустов, ближние шире ----
/** Чайное поле: ряды кустов, ближние шире. */
export const teafield = (): Art => {
  let s = ''
  for (let i = 0; i < 5; i++) {
    const w = 250 + i * 46
    const y = -150 + i * 34
    const d = `M${-w / 2} ${y}q${w / 2}-34 ${w} 0`
    s +=
      stroke(d, '#16323A', 34, 'opacity=".1" transform="translate(4 12)"') +
      stroke(d, '#6F9C6A', 32) +
      stroke(d, '#8DB77F', 25, 'transform="translate(0 -5)"') +
      stroke(d, '#A9CA90', 9, `transform="translate(0 -11)" stroke-dasharray="2 ${22 + i * 2}"`)
  }
  return s + place(196, 14, 1, basket('#8DB77F'))
}
export const pond = (): Art =>
  ellipse(4, -38, 164, 50, '#16323A', 'opacity=".1"') +
  ellipse(0, -44, 164, 50, '#A6C795') +
  ellipse(0, -48, 152, 43, '#8FC3D2') +
  ellipse(-18, -54, 118, 29, '#A6D3DD') +
  stroke('M-92-46h44M-30-32h64M26-60h42', '#D5EDF0', 4) +
  each(
    [
      [66, -34, 22],
      [96, -52, 15],
      [-104, -58, 17],
    ],
    ([x, y, r]) =>
      ellipse(x, y, r, r * 0.42, '#7FB07A') + fill(`M${x} ${y}l${r}-${r * 0.3}v${r * 0.4}z`, '#8FC3D2'),
  ) +
  circle(66, -40, 6, '#F0A9B4') +
  ellipse(-140, -16, 22, 13, '#A7A79C') +
  ellipse(-118, -9, 14, 9, '#8E8F86') +
  stroke('M140-30v-44M150-28v-34M131-28v-30', '#7C9E63', 4) +
  ellipse(140, -78, 4, 10, WOOD.dark) +
  ellipse(150, -66, 4, 9, WOOD.dark)
