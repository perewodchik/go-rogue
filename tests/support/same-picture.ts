// Сравнивает две картинки одного размера страницы: какая доля клеток заметно разная.
import type { Page } from '@playwright/test'

/** Цвет клетки средний: сглаживание букв и сжатие JPEG не мешают, а пропавший рисунок виден сразу. */
const CELL = 20
/** Насколько цвет клетки может отличаться, от 0 до 255. */
const CLOSE = 16

export const differentPart = (page: Page, one: string, two: string): Promise<number> =>
  page.evaluate(
    async ({ one, two, CELL, CLOSE }) => {
      const across = Math.round(innerWidth / CELL)
      const down = Math.round(innerHeight / CELL)
      const cellsOf = async (url: string) => {
        const image = Object.assign(new Image(), { src: url })
        await image.decode()
        const { naturalWidth: width, naturalHeight: height } = image
        const canvas = Object.assign(document.createElement('canvas'), { width, height })
        const paper = canvas.getContext('2d', { willReadFrequently: true })!
        paper.drawImage(image, 0, 0)
        const { data } = paper.getImageData(0, 0, width, height)
        const cells = Array.from({ length: across * down }, () => [0, 0, 0, 0])
        for (let y = 0; y < height; y++)
          for (let x = 0; x < width; x++) {
            const cell = cells[Math.floor((y / height) * down) * across + Math.floor((x / width) * across)]!
            for (let k = 0; k < 4; k++) cell[k]! += data[(y * width + x) * 4 + k]!
          }
        // Последнее число это непрозрачность: по нему видно, сколько точек в клетке.
        return cells.map(([r, g, b, points]) => [r!, g!, b!].map((sum) => (sum / points!) * 255))
      }
      const [first, second] = await Promise.all([cellsOf(one), cellsOf(two)])
      const isDifferent = (cell: number[], i: number) =>
        cell.some((color, k) => Math.abs(color - second[i]![k]!) > CLOSE)
      return first.filter(isDifferent).length / first.length
    },
    { one, two, CELL, CLOSE },
  )
