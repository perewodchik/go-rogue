// Мелочи порта, из которых собраны крупные сцены.
import { type Art, ellipse, fill, rect, shade, stroke, WHITE, WOOD } from './brush.ts'

export const barrel = (): Art =>
  shade(58, 12) +
  fill('M-22-56H22Q30-28 22 0H-22Q-30-28-22-56Z', WOOD.middle) +
  fill('M8-56H22Q30-28 22 0H8Q14-28 8-56Z', WOOD.dark) +
  stroke('M-26-40H26M-26-16H26', '#53657E', 5) +
  ellipse(0, -56, 22, 6, WOOD.light)
/** Морской буй с огоньком. */
export const buoy = (color: string, shadow: string): Art =>
  fill('M-32-14Q0 6 32-14L20-36H-20Z', color) +
  fill('M12-36H20L32-14Q24-9 14-6Z', shadow) +
  fill('M-18-36L-8-82H8L18-36Z', WHITE) +
  fill('M4-82H8L18-36H8Z', '#DDD6C6') +
  rect(-10, -92, 20, 10, '#53657E', 2) +
  ellipse(0, -96, 7, 7, '#F9E3A8')
