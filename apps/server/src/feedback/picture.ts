// Снимок страницы: верим не названию вида, а первым байтам.
import { need } from '../fault.ts'

const MAX_BYTES = 8 * 1024 * 1024

const has = (bytes: Buffer, at: number, text: string) =>
  bytes.toString('latin1', at, at + text.length) === text
const KINDS: Record<string, { ext: string; matches(bytes: Buffer): boolean }> = {
  'image/png': { ext: 'png', matches: (b) => b.length > 24 && has(b, 0, '\x89PNG\r\n\x1a\n') },
  'image/jpeg': { ext: 'jpg', matches: (b) => has(b, 0, '\xff\xd8\xff') },
  'image/webp': { ext: 'webp', matches: (b) => b.length > 16 && has(b, 0, 'RIFF') && has(b, 8, 'WEBP') },
}

export interface Picture {
  ext: string
  bytes: Buffer
}
export function readPicture(url: string): Picture {
  const parts = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(url)
  need(parts, 'shot_bad')
  const [, type, data] = parts as unknown as [string, string, string]
  need(data.length <= (MAX_BYTES * 4) / 3 + 4, 'shot_big', 413)
  const bytes = Buffer.from(data, 'base64')
  const kind = KINDS[type]!
  need(kind.matches(bytes), 'shot_bad')
  return { ext: kind.ext, bytes }
}
