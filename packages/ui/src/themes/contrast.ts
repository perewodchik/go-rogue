import type { ThemeColors } from './theme.ts'

/** Меньше этого мелкий текст читать трудно. */
export const READABLE = 4.5
/** Текст и поверхности, на которых он бывает. */
export const TEXT_PAIRS: readonly [text: keyof ThemeColors, surface: keyof ThemeColors][] = [
  ['ink', 'paper'],
  ['ink', 'paper2'],
  ['ink', 'ground'],
  ['soft', 'paper'],
  ['soft', 'paper2'],
  ['soft', 'ground'],
  ['cloth-ink', 'cloth'],
  ['accent-ink', 'accent'],
  ['soft', 'ground2'],
  ['ink', 'ground2'],
]

/** Кольцу, черте и крупной букве хватает меньшего. */
export const VISIBLE = 3

/** Контраст двух цветов #rrggbb по правилам WCAG: от 1 до 21. */
export function contrast(a: string, b: string): number {
  const [light, dark] = [brightness(a), brightness(b)].sort((x, y) => y - x) as [number, number]
  return (light + 0.05) / (dark + 0.05)
}

function brightness(color: string): number {
  const [r, g, b] = [1, 3, 5].map((at) => {
    const part = parseInt(color.slice(at, at + 2), 16) / 255
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4
  }) as [number, number, number]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
