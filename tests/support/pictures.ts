export const asSource = (picture: Buffer) => `data:image/png;base64,${picture.toString('base64')}`

/** Считает точки, у которых цвет ушёл заметно: мелкую разницу даёт сглаживание. Работает внутри страницы. */
export async function difference({ pair, gapOver }: { pair: string[]; gapOver: number }) {
  const load = async (source: string) => {
    const image = new Image()
    image.src = source
    await image.decode()
    return image
  }
  const images = [await load(pair[0]!), await load(pair[1]!)]
  const width = Math.max(...images.map((image) => image.width))
  const height = Math.max(...images.map((image) => image.height))
  const canvas = document.createElement('canvas')
  canvas.width = width * 3
  canvas.height = height
  const pen = canvas.getContext('2d', { willReadFrequently: true })!
  images.forEach((image, i) => pen.drawImage(image, i * width, 0))
  const [one, two] = [0, 1].map((i) => pen.getImageData(i * width, 0, width, height).data)
  const marks = pen.createImageData(width, height)
  let changed = 0
  for (let i = 0; i < one!.length; i += 4) {
    const gap = Math.max(...[0, 1, 2].map((c) => Math.abs(one![i + c]! - two![i + c]!)))
    if (gap > gapOver) changed++
    marks.data.set([255, 255 - Math.min(255, gap * 3), 255 - Math.min(255, gap * 3), 255], i)
  }
  pen.putImageData(marks, width * 2, 0)
  return { share: changed / (width * height), picture: changed ? canvas.toDataURL('image/png') : '' }
}
