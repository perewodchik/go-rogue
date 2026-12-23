type Tone = 'ground' | 'ground2'

/** Цвет района с добавкой: сам цвет задаёт страница, поэтому смешивает браузер. */
export const mix = (tone: Tone, other: string, percent: number): string =>
  `color-mix(in srgb, var(--${tone}), ${other} ${percent}%)`

/** Случайные числа с заданным началом: пейзаж района всегда один и тот же. */
export function randomFrom(seed: number): () => number {
  let value = seed
  return () => {
    value = (value * 16807) % 2147483647
    return (value - 1) / 2147483646
  }
}
