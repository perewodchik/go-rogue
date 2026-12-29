// Загрузка и распаковка квантованных весов сети KataGo g170e-b10c128 (CC0).
const MAGIC = 0x4f47544b
const MODEL_URL = new URL('./b10c128.bin', import.meta.url)

export interface ConvWeights {
  ky: number
  kx: number
  ic: number
  oc: number
  w: Float32Array
}

export interface NormWeights {
  c: number
  scale: Float32Array
  bias: Float32Array
}

export interface MatWeights {
  ic: number
  oc: number
  w: Float32Array
}

export interface OrdinaryBlock {
  kind: 'ordinary'
  preBN: NormWeights
  regConv: ConvWeights
  midBN: NormWeights
  finConv: ConvWeights
}

export interface PoolBlock {
  kind: 'gpool'
  preBN: NormWeights
  regConv: ConvWeights
  gpoolConv: ConvWeights
  gpoolBN: NormWeights
  gpoolMM: MatWeights
  midBN: NormWeights
  finConv: ConvWeights
}

export type NeuralBlock = OrdinaryBlock | PoolBlock

export interface NeuralModel {
  trunkCh: number
  regCh: number
  gpoolCh: number
  initConv: ConvWeights
  initMM: MatWeights
  blocks: NeuralBlock[]
  tipBN: NormWeights
  p1Conv: ConvWeights
  g1Conv: ConvWeights
  g1BN: NormWeights
  gBiasMM: MatWeights
  p1BN: NormWeights
  p2Conv: ConvWeights
  gPassMM: MatWeights
  v1Conv: ConvWeights
  v1BN: NormWeights
  v2MM: MatWeights
  v2Bias: Float32Array
  v3MM: MatWeights
  v3Bias: Float32Array
  sv3MM: MatWeights
  sv3Bias: Float32Array
  ownConv: ConvWeights
}

class BinaryCursor {
  private readonly view: DataView
  private readonly bytes: Int8Array
  private pos = 0

  constructor(buffer: ArrayBuffer) {
    this.view = new DataView(buffer)
    this.bytes = new Int8Array(buffer)
  }

  u32(): number {
    const value = this.view.getUint32(this.pos, true)
    this.pos += 4
    return value
  }

  f32(count: number): Float32Array {
    const out = new Float32Array(count)
    for (let i = 0; i < count; i++) out[i] = this.view.getFloat32(this.pos + i * 4, true)
    this.pos += count * 4
    return out
  }

  quantized(rows: number, oc: number): Float32Array {
    const scales = this.f32(oc)
    const count = rows * oc
    const out = new Float32Array(count)
    for (let k = 0; k < rows; k++) {
      const row = k * oc
      for (let c = 0; c < oc; c++) out[row + c] = this.bytes[this.pos + row + c]! * scales[c]!
    }
    this.pos += Math.ceil(count / 4) * 4
    return out
  }

  conv(): ConvWeights {
    const ky = this.u32()
    const kx = this.u32()
    const ic = this.u32()
    const oc = this.u32()
    return { ky, kx, ic, oc, w: this.quantized(ky * kx * ic, oc) }
  }

  norm(): NormWeights {
    const c = this.u32()
    return { c, scale: this.f32(c), bias: this.f32(c) }
  }

  mat(): MatWeights {
    const ic = this.u32()
    const oc = this.u32()
    return { ic, oc, w: this.quantized(ic, oc) }
  }

  bias(): Float32Array {
    return this.f32(this.u32())
  }
}

export function unpackModel(buffer: ArrayBuffer): NeuralModel {
  const cur = new BinaryCursor(buffer)
  if (cur.u32() !== MAGIC || cur.u32() !== 1) throw new Error('Неверный формат весов KataGo')
  const numBlocks = cur.u32()
  const trunkCh = cur.u32()
  const regCh = cur.u32()
  const gpoolCh = cur.u32()
  const initConv = cur.conv()
  const initMM = cur.mat()
  const blocks: NeuralBlock[] = []
  for (let i = 0; i < numBlocks; i++) {
    const isPool = cur.u32() === 1
    const preBN = cur.norm()
    const regConv = cur.conv()
    if (isPool) {
      const gpoolConv = cur.conv()
      const gpoolBN = cur.norm()
      const gpoolMM = cur.mat()
      blocks.push({
        kind: 'gpool',
        preBN,
        regConv,
        gpoolConv,
        gpoolBN,
        gpoolMM,
        midBN: cur.norm(),
        finConv: cur.conv(),
      })
    } else {
      blocks.push({ kind: 'ordinary', preBN, regConv, midBN: cur.norm(), finConv: cur.conv() })
    }
  }
  return {
    trunkCh,
    regCh,
    gpoolCh,
    initConv,
    initMM,
    blocks,
    tipBN: cur.norm(),
    p1Conv: cur.conv(),
    g1Conv: cur.conv(),
    g1BN: cur.norm(),
    gBiasMM: cur.mat(),
    p1BN: cur.norm(),
    p2Conv: cur.conv(),
    gPassMM: cur.mat(),
    v1Conv: cur.conv(),
    v1BN: cur.norm(),
    v2MM: cur.mat(),
    v2Bias: cur.bias(),
    v3MM: cur.mat(),
    v3Bias: cur.bias(),
    sv3MM: cur.mat(),
    sv3Bias: cur.bias(),
    ownConv: cur.conv(),
  }
}

let cached: Promise<NeuralModel> | null = null

async function readBinary(): Promise<ArrayBuffer> {
  if (MODEL_URL.protocol === 'file:' && 'process' in globalThis) {
    const mod = 'node:fs/promises'
    const fs = (await import(/* @vite-ignore */ mod)) as {
      readFile(url: URL): Promise<Uint8Array>
    }
    const bytes = await fs.readFile(MODEL_URL)
    return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer
  }
  const response = await fetch(MODEL_URL)
  if (!response.ok) throw new Error(`Не удалось загрузить сеть: ${response.status}`)
  return response.arrayBuffer()
}

/** Загружает сеть один раз и держит её в памяти потока. */
export function loadNeuralModel(): Promise<NeuralModel> {
  if (!cached) {
    cached = readBinary().then(unpackModel)
    cached.catch(() => {
      cached = null
    })
  }
  return cached
}
