// Свет на столе. Двигает его CSS, поэтому партия не тормозит.
import { makeCanvas } from '../matter/math.ts'
import styles from './scene.module.css'

export type Light = 'leaf' | 'bamboo' | 'lamp' | 'dusk'
const WIDTH = 900
const HEIGHT = 580

export function makeLight(kind: Light): HTMLElement {
  const layer = document.createElement('div')
  const leaves = kind === 'leaf' || kind === 'bamboo'
  layer.className = `${styles['light']} ${styles[leaves ? 'leaves' : kind]}`
  if (leaves) layer.style.backgroundImage = `url(${branchShadow(kind)})`
  return layer
}

const random = (i: number) => {
  const v = Math.sin(i * 91.7 + 4) * 9973
  return v - Math.floor(v)
}

/** Тень ветки: листья рисуются маленькими и размываются, а растягивает их страница. */
function branchShadow(kind: 'leaf' | 'bamboo'): string {
  const canvas = makeCanvas(WIDTH, HEIGHT)
  const pen = canvas.getContext('2d')!
  pen.fillStyle = pen.strokeStyle = '#2b2450'
  for (let branch = 0; branch < 5; branch++) {
    const near = branch % 2 === 0
    pen.filter = `blur(${near ? 4 : 9}px)`
    pen.globalAlpha = near ? 1 : 0.6
    const x = WIDTH * (0.3 + branch * 0.2)
    const y = -30
    const angle = 1.9 + random(branch) * 0.7
    const length = 330 + random(branch + 9) * 190
    const along = (t: number): [number, number] => [
      x + Math.cos(angle) * length * t,
      y + Math.sin(angle) * length * t,
    ]
    pen.lineWidth = 5
    pen.beginPath()
    pen.moveTo(x, y)
    pen.lineTo(...along(1))
    pen.stroke()
    for (let i = 0; i < 17; i++) {
      const side = i % 2 ? 1 : -1
      pen.save()
      pen.translate(...along(0.1 + i / 18))
      pen.rotate(angle + side * (0.55 + random(i + branch) * 0.6))
      drawLeaf(pen, 17 + random(branch * 20 + i) * 15, kind)
      pen.restore()
    }
  }
  return canvas.toDataURL()
}

function drawLeaf(pen: CanvasRenderingContext2D, size: number, kind: 'leaf' | 'bamboo'): void {
  const [middle, wide, tip] = kind === 'bamboo' ? [1.6, 0.6, 4.4] : [0.9, 0.95, 2.3]
  pen.beginPath()
  pen.moveTo(0, 0)
  pen.quadraticCurveTo(size * middle, -size * wide, size * tip, 0)
  pen.quadraticCurveTo(size * middle, size * wide, 0, 0)
  pen.fill()
}
