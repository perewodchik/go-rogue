export interface Shadow {
  x: number
  y: number
  r: number
  /** Высота камня над доской, от 0 до 1. */
  lift?: number
  tint?: string
  alpha?: number
}

/** Тень камня: плотная у касания и мягкая в сторону от окна. */
export function drawShadow(pen: CanvasRenderingContext2D, shadow: Shadow): void {
  const { x, y, r, lift = 0, tint = '40,18,4', alpha = 1 } = shadow
  const away = r * (0.19 + lift * 0.8)
  const strength = alpha * (0.66 - lift * 0.36)
  spot(pen, {
    x: x + away * 0.85,
    y: y + away * 1.15,
    inner: Math.max(0, r * (0.7 - lift * 0.42)),
    outer: r * (1.12 + lift * 0.34),
    stops: [
      [0, `rgba(${tint},${strength})`],
      [0.55, `rgba(${tint},${strength * 0.52})`],
      [1, `rgba(${tint},0)`],
    ],
  })
  if (lift < 0.3)
    spot(pen, {
      x: x + r * 0.03,
      y: y + r * 0.05,
      inner: r * 0.86,
      outer: r * 1.08,
      stops: [
        [0, `rgba(${tint},${alpha * 0.55 * (1 - lift * 3.3)})`],
        [1, `rgba(${tint},0)`],
      ],
    })
}

interface Spot {
  x: number
  y: number
  inner: number
  outer: number
  stops: [number, string][]
}
/** Круг, который гаснет к краю. */
export function spot(pen: CanvasRenderingContext2D, { x, y, inner, outer, stops }: Spot): void {
  const fill = pen.createRadialGradient(x, y, inner, x, y, outer)
  for (const [at, color] of stops) fill.addColorStop(at, color)
  pen.fillStyle = fill
  pen.beginPath()
  pen.arc(x, y, outer, 0, 7)
  pen.fill()
}
