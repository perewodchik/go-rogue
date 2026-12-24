// Кадры Fox: длина, вид сообщения, сжатие, сумма для проверки.
import { deflateSync, inflateSync } from 'node:zlib'

export interface Frame {
  type: number
  body: Buffer
}

/** С такой длины её пишут иначе: две метки и четыре байта. */
const LONG = 0x7fff
const LONG_MARK = 0x000b
const RAW = 0
const PACKED = 2
/** Вид, метка сжатия и сумма. */
const AROUND = 7
const MOST = 10 * 1024 * 1024

export function adler32(bytes: Uint8Array): number {
  let a = 1
  let b = 0
  for (const byte of bytes) {
    a = (a + byte) % 65521
    b = (b + a) % 65521
  }
  return ((b << 16) | a) >>> 0
}

export function packFrame({ type, body }: Frame): Buffer {
  const packed = deflateSync(body, { level: 9 })
  const isPacked = packed.length < body.length
  const content = isPacked ? packed : body
  const length = content.length + AROUND
  const head = Buffer.alloc(length < LONG ? 2 : 8)
  if (length < LONG) head.writeUInt16BE(length)
  else {
    head.writeUInt16BE(LONG)
    head.writeUInt16BE(LONG_MARK, 2)
    head.writeUInt32BE(length, 4)
  }
  const start = Buffer.from([type >> 8, type & 255, isPacked ? PACKED : RAW])
  const sum = Buffer.alloc(4)
  sum.writeUInt32BE(adler32(Buffer.concat([start, content])))
  return Buffer.concat([head, start, content, sum])
}

/** Собирает кадры из кусков, на которые их порезала сеть. Кривой кадр это ошибка: дальше читать нельзя. */
export class FrameReader {
  private rest: Buffer = Buffer.alloc(0)

  push(chunk: Buffer): Frame[] {
    this.rest = this.rest.length ? Buffer.concat([this.rest, chunk]) : chunk
    const frames: Frame[] = []
    for (;;) {
      const size = this.nextSize()
      if (!size || this.rest.length < size.head + size.length) return frames
      frames.push(open(this.rest.subarray(size.head, size.head + size.length)))
      this.rest = this.rest.subarray(size.head + size.length)
    }
  }

  private nextSize(): { head: number; length: number } | null {
    const { rest } = this
    if (rest.length < 2) return null
    const short = rest.readUInt16BE()
    if (short > LONG) throw new Error('Неверная длина кадра Fox')
    if (short === LONG && rest.length < 8) return null
    const length = short === LONG ? rest.readUInt32BE(4) : short
    if (length < AROUND || length > MOST) throw new Error('Неверная длина кадра Fox')
    return { head: short === LONG ? 8 : 2, length }
  }
}

function open(bytes: Buffer): Frame {
  const content = bytes.subarray(3, -4)
  if (adler32(bytes.subarray(0, -4)) !== bytes.readUInt32BE(bytes.length - 4))
    throw new Error('Кадр Fox повреждён')
  const mark = bytes[2]
  if (mark !== RAW && mark !== PACKED) throw new Error(`Неизвестное сжатие Fox: ${mark}`)
  const body = mark === PACKED ? inflateSync(content, { maxOutputLength: MOST }) : Buffer.from(content)
  return { type: bytes.readUInt16BE(), body }
}
