// Плоская сцена: рисунок стола, живые мелочи, чаши, доска, свет.
// Новая сцена из рисунка это одна запись в scenes.ts.
import { BoardView } from '../view/BoardView.ts'
import { BowlsLayer } from './BowlsLayer.ts'
import type { Effect } from './effects.ts'
import { type Light, makeLight } from './light.ts'
import styles from './scene.module.css'
import type { Scene, SceneContext, SceneDef } from './types.ts'

export interface FlatScene extends Omit<SceneDef, 'mount'> {
  color?: string
  light?: Light
  effect?: () => Effect
}

export const flatScene = (def: FlatScene): SceneDef => ({
  ...def,
  mount: (host, context) => mountFlat(def, host, context),
})

const add = <Tag extends 'div' | 'canvas'>(host: HTMLElement, tag: Tag, look: string) => {
  const element = document.createElement(tag)
  element.className = styles[look]!
  host.append(element)
  return element
}

function mountFlat(def: FlatScene, host: HTMLElement, context: SceneContext): Scene {
  const root = add(host, 'div', 'scene')
  root.dataset['scene'] = def.id
  addBackground(root, def, context)
  const moving = !!def.effect && !context.still && !context.calm?.()
  const effect = runEffect(root, def, moving)
  const seat = document.createElement('div')
  const view = new BoardView(seat, { ...context, pad: 160 })
  const bowls = new BowlsLayer(root, seat, view)
  bowls.canvas.className = styles['bowls']!
  seat.className = styles['board']!
  root.append(bowls.canvas, seat)
  view.resize()
  const lamp = lampSwitch(root, def.light)
  lamp.set(!!context.light)
  const refresh = (visible: boolean) => root.classList.toggle(styles['withBowls']!, visible)
  bowls.canvas.hidden = true
  const observer = new ResizeObserver(() => {
    effect.resize()
    refresh(bowls.draw())
  })
  observer.observe(root)
  const spotOf: Scene['spotOf'] = (point) => {
    const spot = view.spotOf(point)
    const [inner, outer] = [seat.getBoundingClientRect(), root.getBoundingClientRect()]
    return { x: spot.x + inner.left - outer.left, y: spot.y + inner.top - outer.top, r: spot.r }
  }
  return {
    setView: (shown) => view.setView(shown),
    setStones: (black, white) => view.setStones(black, white),
    marks: (marks) => view.marks(marks),
    territory: (land) => view.territory(land),
    ghost: (point, color) => view.ghost(point, color),
    pick: (x, y) => view.pick(x, y),
    redraw: () => view.draw(),
    spotOf,
    place(point, color, options) {
      effect.onMove(() => spotOf(point))
      const from = bowls.from(color)
      return view.place(point, color, from ? { ...options, from } : options)
    },
    remove(points) {
      const color = points[0] && view.colorAt(points[0])
      return view.remove(points, color ? bowls.lidFor(color) : undefined)
    },
    bowls: (shown) => refresh(bowls.show(shown)),
    setLook({ light, ...look }) {
      if (light !== undefined) lamp.set(light)
      view.setLook(look)
      refresh(bowls.draw())
    },
    destroy() {
      effect.stop()
      observer.disconnect()
      view.destroy()
      root.remove()
    },
  }
}

function addBackground(root: HTMLElement, { image, color }: FlatScene, context: SceneContext): void {
  const { style } = add(root, 'div', 'background')
  if (image) style.backgroundImage = `url("${context.image(image)}")`
  if (color) style.backgroundColor = color
}

/** Свет лежит поверх доски, поэтому встаёт последним. */
function lampSwitch(root: HTMLElement, light?: Light) {
  let layer: HTMLElement | null = null
  return {
    set(on: boolean) {
      if (!!layer === on) return
      layer?.remove()
      layer = on && light ? makeLight(light) : null
      if (layer) root.append(layer)
    },
  }
}

function runEffect(root: HTMLElement, def: FlatScene, moving: boolean) {
  const canvas = add(root, 'canvas', 'effect')
  const effect = def.effect?.()
  const resize = () => {
    canvas.width = root.clientWidth
    canvas.height = root.clientHeight
  }
  resize()
  const start = performance.now()
  let tick = 0
  const pen = canvas.getContext('2d')!
  const loop = (now: number) => {
    if (root.offsetParent !== null) {
      pen.clearRect(0, 0, canvas.width, canvas.height)
      effect!.draw(pen, (now - start) / 1000, canvas.width, canvas.height)
    }
    tick = requestAnimationFrame(loop)
  }
  if (moving) tick = requestAnimationFrame(loop)
  return {
    resize,
    onMove: (at: () => Parameters<NonNullable<Effect['onMove']>>[0]) => {
      if (moving) effect!.onMove?.(at())
    },
    stop: () => cancelAnimationFrame(tick),
  }
}
