// Холмы от дальнего к ближнему: за гребнем деревья или дома, перед ним земля.
import { type Art, round, stroke } from './drawings/brush.ts'
import type { Crest, Ground } from './ground.ts'
import { mix } from './tones.ts'

export const drawHills = (crests: Crest[], ground: Ground, id: string): Art =>
  crests
    .map((crest, i) => {
      const low = crests[i + 1]?.y ?? ground.height
      const { left } = ground
      const outline = `${lineOf(crest, ground)}V${round(low + 90)}H${round(left - 20)}Z`
      const color = `url(#${crest.kind === 'first' ? 'hill0' : 'hill'}${id})`
      return `${behind(crest, i, ground)}<path fill="${color}" d="${outline}"/>${i ? '' : soilOf(ground, id)}${kerbOf(crest, ground)}`
    })
    .join('')

/** Рисунок не обрывается чертой: его земля понемногу становится нашей. */
function soilOf({ left, right, layout }: Ground, id: string): Art {
  const h = layout.frame.phone ? 190 : 280
  return `<path fill="url(#soil${id})" d="M${round(left)} -2H${round(right)}V${h}H${round(left)}Z"/>`
}

function lineOf({ lineY }: Crest, { left, right }: Ground, dy = 0): string {
  let path = ''
  for (let x = left - 20; x <= right + 40; x += 36)
    path += `${path ? 'L' : 'M'}${round(x)} ${round(lineY(x) + dy)}`
  return path
}
const kerbOf = (crest: Crest, ground: Ground): Art =>
  ground.terrain.kerb && crest.kind !== 'first'
    ? stroke(lineOf(crest, ground, 3), mix('ground2', '#6b3b30', 18), 11) +
      stroke(lineOf(crest, ground, -2), mix('ground', '#fff', 42), 5)
    : ''

/** За гребнем, от краёв страницы внутрь, пока не мешает дороге и подписям. */
function behind(crest: Crest, index: number, ground: Ground): Art {
  const { look, terrain, layout, busy, left, right } = ground
  if (crest.kind === 'first' || !look.back) return ''
  const { phone } = layout.frame
  const middle = crest.kind === 'middle'
  const room = terrain.kerb ? 330 : 190
  // Прямо под рисунком рынка улица свободна: дома вплотную к лавкам спорили бы с ним.
  if (terrain.kerb && crest.y < room + 120) return ''
  const near = busy.filter(({ y, h }) => y < crest.y + 24 && y + h > crest.y - room * (phone ? 0.55 : 1))
  const until = Math.min(right, ...near.map(({ x }) => x)) - 14
  const from = Math.max(left, ...near.map(({ x, w }) => x + w)) + 14
  const draw = (middle && look.mid) || (crest.kind === 'last' && look.last) || look.back
  const scale = phone ? 0.62 : 1

  const wing = (x0: number, x1: number, n: number): Art => {
    const w = Math.min(middle ? 360 : 620, Math.abs(x1 - x0))
    const s = Math.sign(x1 - x0)
    if (w < 60) return ''
    ground.wings.push({
      x: s > 0 ? x0 : x0 - w,
      y: crest.y - room * scale,
      w,
      h: room * scale + 6,
      crest: index,
    })
    const art = draw(0, (s * w) / scale, (x) => crest.lineY(x0 + x * scale) / scale, index * 2 + n)
    return `<g transform="translate(${round(x0)} 0) scale(${scale})">${art}</g>`
  }
  const roomLeft = until - left
  const roomRight = right - from
  return (
    (!middle || roomLeft >= roomRight ? wing(left - 10, until, 0) : '') +
    (!middle || roomRight > roomLeft ? wing(right + 10, from, 1) : '')
  )
}
