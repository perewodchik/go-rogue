// Линейка браузера: текст меряет на холсте, сценку один раз в невидимом svg.
import { scenes } from './landscape/drawings/scenes.ts'
import type { Box } from './layout/geometry.ts'
import type { Ruler } from './layout/ruler.ts'

const boxes = new Map<string, Box>()
function measureScene(look: string): Box {
  const holder = document.createElement('div')
  holder.innerHTML =
    '<svg width="10" height="10" aria-hidden="true" ' +
    `style="position:absolute;left:0;top:0;visibility:hidden;overflow:visible"><g>${scenes[look]?.() ?? ''}</g></svg>`
  document.body.append(holder)
  const { x, y, width, height } = holder.querySelector('g')!.getBBox()
  holder.remove()
  return { x, y, w: width, h: height }
}

let pen: CanvasRenderingContext2D | undefined
/** Шрифт спрашиваем каждый раз: у китайского он другой. */
export function browserRuler(): Ruler {
  pen ??= document.createElement('canvas').getContext('2d')!
  const ink = pen
  const font = getComputedStyle(document.documentElement).getPropertyValue('--font-text')
  return {
    text(text, size) {
      ink.font = `800 ${size}px ${font}`
      return ink.measureText(text).width
    },
    scene(look) {
      const box = boxes.get(look) ?? measureScene(look)
      boxes.set(look, box)
      return box
    },
  }
}
