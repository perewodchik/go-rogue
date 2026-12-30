import { multiply } from '@tropa/ui'
import type { Art } from './drawings/brush.ts'

/**
 * Пейзаж при тёмной теме: каждый его цвет проходит через то же стекло, что и рисунок места,
 * поэтому стыка между ними не видно. Полупрозрачные тени и ссылки на заливки остаются как были.
 */
export const behindGlass = (art: Art, glass: string): Art =>
  art.replace(/(?<!\()#(?:[\da-f]{6}|[\da-f]{3})(?![\da-f])/gi, (color) => multiply(color, glass))
