// Живые мелочи на столе. Рисуются на холсте между фоном и доской.
import type { Spot } from '../view/frame.ts'

type Pen = CanvasRenderingContext2D
export interface Effect {
  /** seconds прошло с начала сцены. */
  draw(pen: Pen, seconds: number, width: number, height: number): void
  /** Поставили камень. */
  onMove?(at: Spot): void
}

/** От каждого хода расходятся круги на воде. */
export function ripples(): Effect {
  let rings: (Spot & { start?: number })[] = []
  return {
    onMove: (at) => rings.push({ ...at }),
    draw(pen, seconds) {
      rings = rings.filter((ring) => {
        const age = seconds - (ring.start ??= seconds)
        if (age > 3) return false
        for (let i = 0; i < 3; i++) {
          const wave = age - i * 0.28
          if (wave < 0) continue
          pen.globalAlpha = Math.max(0, 0.5 * (1 - wave / 2.6))
          pen.strokeStyle = '#fff'
          pen.lineWidth = 3
          pen.beginPath()
          pen.arc(ring.x, ring.y, ring.r + wave * 260, 0, 7)
          pen.stroke()
        }
        return true
      })
      pen.globalAlpha = 1
    },
  }
}

/** Редкие падающие листья или снежинки. */
export const drift = (color: string, count: number, shape: 'leaf' | 'flake') => (): Effect => {
  const pieces = Array.from({ length: count }, (_, i) => ({
    x: Math.random(),
    y: Math.random(),
    size: 0.5 + Math.random(),
    phase: i * 1.7,
  }))
  return {
    draw(pen, seconds, width, height) {
      for (const { x, y, size, phase } of pieces) {
        pen.save()
        pen.translate(
          (x + Math.sin(seconds * 0.35 + phase) * 0.025) * width,
          ((y + seconds * 0.018 * size) % 1.1) * height - 20,
        )
        pen.rotate(seconds * 0.4 * size + phase)
        pen.fillStyle = color
        pen.globalAlpha = 0.85
        pen.beginPath()
        if (shape === 'leaf') pen.ellipse(0, 0, 13 * size, 4.5 * size, 0, 0, 7)
        else pen.arc(0, 0, 4 * size, 0, 7)
        pen.fill()
        pen.restore()
      }
    },
  }
}
