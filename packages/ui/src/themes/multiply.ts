/** Цвет #rrggbb или #rgb сквозь цветное стекло. Белый становится цветом стекла, чёрный не меняется. */
export function multiply(color: string, glass: string): string {
  const parts = channels(color).map((part, i) => Math.round((part * channels(glass)[i]!) / 255))
  return `#${parts.map((part) => part.toString(16).padStart(2, '0')).join('')}`
}
function channels(color: string): number[] {
  const long = color.length === 4 ? color.replace(/[^#]/g, '$&$&') : color
  return [1, 3, 5].map((at) => parseInt(long.slice(at, at + 2), 16))
}
