// Сжимает сеть KataGo g170-b6c96 (CC0) в компактный двоичный вид int8 по выходным каналам (~1 МБ).
// Запуск: node packages/engine/build/pack-model.ts [.work/b6c96.bin.gz]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { gunzipSync } from 'node:zlib'

const SOURCE = resolve(process.argv[2] ?? '.work/b10c128.bin.gz')
const TARGET = resolve(import.meta.dirname, '../src/neural/b10c128.bin')
const MAGIC = 0x4f47544b // 'KTGO'

class Reader {
  private readonly buf: Buffer
  private pos = 0

  constructor(buf: Buffer) {
    this.buf = buf
  }

  token(): string {
    const { buf } = this
    while (this.pos < buf.length && buf[this.pos]! <= 32) this.pos++
    const start = this.pos
    while (this.pos < buf.length && buf[this.pos]! > 32) this.pos++
    return buf.subarray(start, this.pos).toString('ascii')
  }

  num(): number {
    return Number(this.token())
  }

  floats(count: number): Float32Array {
    const { buf } = this
    while (this.pos < buf.length && buf[this.pos]! <= 32) this.pos++
    if (buf.subarray(this.pos, this.pos + 5).toString('ascii') !== '@BIN@')
      throw new Error(`Ожидался блок @BIN@ на смещении ${this.pos}`)
    this.pos += 5
    const out = new Float32Array(count)
    const view = new DataView(buf.buffer, buf.byteOffset + this.pos, count * 4)
    for (let i = 0; i < count; i++) out[i] = view.getFloat32(i * 4, true)
    this.pos += count * 4
    return out
  }
}

class Writer {
  private readonly parts: Buffer[] = []

  u32(...values: number[]): void {
    const buf = Buffer.alloc(values.length * 4)
    values.forEach((v, i) => buf.writeUInt32LE(v, i * 4))
    this.parts.push(buf)
  }

  f32(values: Float32Array): void {
    const buf = Buffer.alloc(values.length * 4)
    const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength)
    for (let i = 0; i < values.length; i++) view.setFloat32(i * 4, values[i]!, true)
    this.parts.push(buf)
  }

  quantized(weights: Float32Array, outChannels: number): void {
    const rows = weights.length / outChannels
    const scales = new Float32Array(outChannels)
    const padded = Math.ceil(weights.length / 4) * 4
    const bytes = new Int8Array(padded)
    for (let oc = 0; oc < outChannels; oc++) {
      let max = 0
      for (let k = 0; k < rows; k++) {
        const value = Math.abs(weights[k * outChannels + oc]!)
        if (value > max) max = value
      }
      const scale = max / 127 || 1e-8
      scales[oc] = scale
      for (let k = 0; k < rows; k++)
        bytes[k * outChannels + oc] = Math.round(weights[k * outChannels + oc]! / scale)
    }
    this.f32(scales)
    this.parts.push(Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength))
  }

  finish(): Buffer {
    return Buffer.concat(this.parts)
  }
}

function copyConv(input: Reader, out: Writer): void {
  input.token()
  const ky = input.num()
  const kx = input.num()
  const ic = input.num()
  const oc = input.num()
  input.num()
  input.num()
  out.u32(ky, kx, ic, oc)
  out.quantized(input.floats(ky * kx * ic * oc), oc)
}

function copyNorm(input: Reader, out: Writer): void {
  input.token()
  const c = input.num()
  const eps = input.num()
  const hasScale = input.num()
  const hasBias = input.num()
  const mean = input.floats(c)
  const variance = input.floats(c)
  const scale = hasScale ? input.floats(c) : new Float32Array(c).fill(1)
  const bias = hasBias ? input.floats(c) : new Float32Array(c)
  const mergedScale = new Float32Array(c)
  const mergedBias = new Float32Array(c)
  for (let i = 0; i < c; i++) {
    mergedScale[i] = scale[i]! / Math.sqrt(variance[i]! + eps)
    mergedBias[i] = bias[i]! - mergedScale[i]! * mean[i]!
  }
  out.u32(c)
  out.f32(mergedScale)
  out.f32(mergedBias)
}

function copyMat(input: Reader, out: Writer): void {
  input.token()
  const ic = input.num()
  const oc = input.num()
  out.u32(ic, oc)
  out.quantized(input.floats(ic * oc), oc)
}

function copyBias(input: Reader, out: Writer): void {
  input.token()
  const c = input.num()
  out.u32(c)
  out.f32(input.floats(c))
}

function copyHeads(input: Reader, out: Writer): void {
  input.token()
  copyConv(input, out)
  copyConv(input, out)
  copyNorm(input, out)
  input.token()
  copyMat(input, out)
  copyNorm(input, out)
  input.token()
  copyConv(input, out)
  copyMat(input, out)
  input.token()
  copyConv(input, out)
  copyNorm(input, out)
  input.token()
  copyMat(input, out)
  copyBias(input, out)
  input.token()
  copyMat(input, out)
  copyBias(input, out)
  copyMat(input, out)
  copyBias(input, out)
  copyConv(input, out)
}

function packModel(raw: Buffer): Buffer {
  const input = new Reader(raw)
  const out = new Writer()
  input.token()
  const version = input.num()
  const inCh = input.num()
  const globCh = input.num()
  if (version !== 8 || inCh !== 22 || globCh !== 19)
    throw new Error(`Ожидалась сеть KataGo v8 (22/19), получено v${version} (${inCh}/${globCh})`)
  input.token()
  const numBlocks = input.num()
  const trunkCh = input.num()
  input.num()
  const regCh = input.num()
  input.num()
  const gpoolCh = input.num()
  out.u32(MAGIC, 1, numBlocks, trunkCh, regCh, gpoolCh)
  copyConv(input, out)
  copyMat(input, out)
  for (let i = 0; i < numBlocks; i++) {
    const kind = input.token()
    input.token()
    const isPool = kind === 'gpool_block'
    out.u32(isPool ? 1 : 0)
    copyNorm(input, out)
    input.token()
    copyConv(input, out)
    if (isPool) {
      copyConv(input, out)
      copyNorm(input, out)
      input.token()
      copyMat(input, out)
    }
    copyNorm(input, out)
    input.token()
    copyConv(input, out)
  }
  copyNorm(input, out)
  input.token()
  copyHeads(input, out)
  return out.finish()
}

const packed = packModel(gunzipSync(readFileSync(SOURCE)))
mkdirSync(dirname(TARGET), { recursive: true })
writeFileSync(TARGET, packed)
console.log(`Сохранено ${TARGET}: ${(packed.byteLength / 1024).toFixed(1)} КБ`)
