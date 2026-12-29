// Прямой проход свёрточной сети KataGo b6c96 на чистых типизированных массивах (без аллокаций на ход).
import type { Grid, Side } from '@tropa/go'
import { fillFeatures, GLOBAL_CHANNELS, SPATIAL_CHANNELS, symIndex } from './features.ts'
import type { ConvWeights, MatWeights, NeuralModel, NormWeights } from './weights.ts'

export interface NeuralOutput {
  /** Логиты ходов по клеткам y * size + x, последний элемент (size * size) — пас. */
  logits: Float32Array
  /** Вероятность победы ходящего [0..1]. */
  win: number
  /** Ожидаемый перевес ходящего в очках. */
  lead: number
  /** Оценка принадлежности каждого пункта y * size + x от −1 (соперник) до 1 (ходящий). */
  ownership: Float32Array
}

const MAX_AREA = 19 * 19
const MAX_CH = 128
const MAX_HEAD = 64
const ws = {
  spatial: new Float32Array(MAX_AREA * SPATIAL_CHANNELS),
  global: new Float32Array(GLOBAL_CHANNELS),
  col: new Float32Array(MAX_AREA * 9 * MAX_CH),
  trunk: new Float32Array(MAX_AREA * MAX_CH),
  scratch: new Float32Array(MAX_AREA * MAX_CH),
  regOut: new Float32Array(MAX_AREA * MAX_CH),
  regAct: new Float32Array(MAX_AREA * MAX_CH),
  gpOut: new Float32Array(MAX_AREA * MAX_HEAD),
  gpAct: new Float32Array(MAX_AREA * MAX_HEAD),
  p1: new Float32Array(MAX_AREA * MAX_HEAD),
  g1: new Float32Array(MAX_AREA * MAX_HEAD),
  g1Act: new Float32Array(MAX_AREA * MAX_HEAD),
  p1Act: new Float32Array(MAX_AREA * MAX_HEAD),
  v1: new Float32Array(MAX_AREA * MAX_HEAD),
  v1Act: new Float32Array(MAX_AREA * MAX_HEAD),
  symLogits: new Float32Array(MAX_AREA + 1),
  symOwn: new Float32Array(MAX_AREA),
}

function gemm(
  a: Float32Array,
  b: Float32Array,
  c: Float32Array,
  rows: number,
  inner: number,
  cols: number,
  accumulate: boolean,
): void {
  if (!accumulate) c.fill(0, 0, rows * cols)
  const cols4 = cols - (cols % 4)
  for (let m = 0; m < rows; m++) {
    const aRow = m * inner
    const cRow = m * cols
    for (let k = 0; k < inner; k++) {
      const val = a[aRow + k]!
      if (val === 0) continue
      const bRow = k * cols
      let n = 0
      for (; n < cols4; n += 4) {
        c[cRow + n]! += val * b[bRow + n]!
        c[cRow + n + 1]! += val * b[bRow + n + 1]!
        c[cRow + n + 2]! += val * b[bRow + n + 2]!
        c[cRow + n + 3]! += val * b[bRow + n + 3]!
      }
      for (; n < cols; n++) c[cRow + n]! += val * b[bRow + n]!
    }
  }
}

function im2col(input: Float32Array, col: Float32Array, size: number, ic: number, kSize: number): void {
  const half = (kSize - 1) >> 1
  const width = kSize * kSize * ic
  col.fill(0, 0, size * size * width)
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      let dst = (y * size + x) * width
      for (let ky = -half; ky <= half; ky++) {
        const ny = y + ky
        if (ny < 0 || ny >= size) {
          dst += kSize * ic
          continue
        }
        for (let kx = -half; kx <= half; kx++) {
          const nx = x + kx
          if (nx >= 0 && nx < size) {
            const src = (ny * size + nx) * ic
            col.set(input.subarray(src, src + ic), dst)
          }
          dst += ic
        }
      }
    }
}

function conv2d(
  layer: ConvWeights,
  input: Float32Array,
  output: Float32Array,
  size: number,
  accumulate = false,
): void {
  const area = size * size
  if (layer.ky === 1 && layer.kx === 1) gemm(input, layer.w, output, area, layer.ic, layer.oc, accumulate)
  else {
    im2col(input, ws.col, size, layer.ic, layer.ky)
    gemm(ws.col, layer.w, output, area, layer.ky * layer.kx * layer.ic, layer.oc, accumulate)
  }
}

function bnRelu(
  norm: NormWeights,
  input: Float32Array,
  output: Float32Array,
  area: number,
  extra?: Float32Array,
): void {
  const { c: channels, scale, bias } = norm
  for (let xy = 0; xy < area; xy++) {
    const off = xy * channels
    for (let c = 0; c < channels; c++) {
      const sum = extra ? input[off + c]! + extra[c]! : input[off + c]!
      const val = sum * scale[c]! + bias[c]!
      output[off + c] = val > 0 ? val : 0
    }
  }
}

function poolGPool(input: Float32Array, area: number, channels: number): Float32Array {
  const out = new Float32Array(channels * 3)
  out.fill(-1, channels * 2, channels * 3)
  for (let xy = 0; xy < area; xy++) {
    const off = xy * channels
    for (let c = 0; c < channels; c++) {
      const val = input[off + c]!
      out[c]! += val
      if (val > out[channels * 2 + c]!) out[channels * 2 + c] = val
    }
  }
  const factor = (Math.sqrt(area) - 14) * 0.1
  for (let c = 0; c < channels; c++) {
    const mean = out[c]! / area
    out[c] = mean
    out[channels + c] = mean * factor
  }
  return out
}

function poolValue(input: Float32Array, area: number, channels: number): Float32Array {
  const out = new Float32Array(channels * 3)
  for (let xy = 0; xy < area; xy++) {
    const off = xy * channels
    for (let c = 0; c < channels; c++) out[c]! += input[off + c]!
  }
  const shift = Math.sqrt(area) - 14
  const f1 = shift * 0.1
  const f2 = shift * shift * 0.01 - 0.1
  for (let c = 0; c < channels; c++) {
    const mean = out[c]! / area
    out[c] = mean
    out[channels + c] = mean * f1
    out[channels * 2 + c] = mean * f2
  }
  return out
}

function matVec(mat: MatWeights, vec: Float32Array, bias?: Float32Array, relu = false): Float32Array {
  const out = new Float32Array(mat.oc)
  gemm(vec, mat.w, out, 1, mat.ic, mat.oc, false)
  if (bias) for (let i = 0; i < mat.oc; i++) out[i]! += bias[i]!
  if (relu) for (let i = 0; i < mat.oc; i++) if (out[i]! < 0) out[i] = 0
  return out
}

function runTrunk(model: NeuralModel, size: number): void {
  const area = size * size
  conv2d(model.initConv, ws.spatial, ws.trunk, size)
  const gBias = matVec(model.initMM, ws.global)
  for (let xy = 0; xy < area; xy++)
    for (let c = 0; c < model.trunkCh; c++) ws.trunk[xy * model.trunkCh + c]! += gBias[c]!
  for (const block of model.blocks) {
    bnRelu(block.preBN, ws.trunk, ws.scratch, area)
    conv2d(block.regConv, ws.scratch, ws.regOut, size)
    let extra: Float32Array | undefined
    if (block.kind === 'gpool') {
      conv2d(block.gpoolConv, ws.scratch, ws.gpOut, size)
      bnRelu(block.gpoolBN, ws.gpOut, ws.gpAct, area)
      extra = matVec(block.gpoolMM, poolGPool(ws.gpAct, area, block.gpoolBN.c))
    }
    bnRelu(block.midBN, ws.regOut, ws.regAct, area, extra)
    conv2d(block.finConv, ws.regAct, ws.trunk, size, true)
  }
  bnRelu(model.tipBN, ws.trunk, ws.scratch, area)
}

export function evaluateBoard(
  model: NeuralModel,
  grid: Grid,
  pla: Side,
  komi: number,
  sym: number,
): NeuralOutput {
  const { size } = grid
  const area = size * size
  fillFeatures(grid, pla, komi, sym, ws.spatial, ws.global)
  runTrunk(model, size)

  conv2d(model.p1Conv, ws.scratch, ws.p1, size)
  conv2d(model.g1Conv, ws.scratch, ws.g1, size)
  bnRelu(model.g1BN, ws.g1, ws.g1Act, area)
  const g1Pool = poolGPool(ws.g1Act, area, model.g1BN.c)
  bnRelu(model.p1BN, ws.p1, ws.p1Act, area, matVec(model.gBiasMM, g1Pool))
  conv2d(model.p2Conv, ws.p1Act, ws.symLogits.subarray(0, area), size)
  ws.symLogits[area] = matVec(model.gPassMM, g1Pool)[0]!

  conv2d(model.v1Conv, ws.scratch, ws.v1, size)
  bnRelu(model.v1BN, ws.v1, ws.v1Act, area)
  const v2 = matVec(model.v2MM, poolValue(ws.v1Act, area, model.v1BN.c), model.v2Bias, true)
  const v3 = matVec(model.v3MM, v2, model.v3Bias)
  const sv3 = matVec(model.sv3MM, v2, model.sv3Bias)
  conv2d(model.ownConv, ws.v1Act, ws.symOwn, size)

  const vMax = Math.max(v3[0]!, v3[1]!, v3[2]!)
  const ew = Math.exp(v3[0]! - vMax)
  const el = Math.exp(v3[1]! - vMax)
  const en = Math.exp(v3[2]! - vMax)
  const vSum = ew + el + en
  const win = ew / vSum
  const lead = sv3[2]! * 20 * (1 - en / vSum)

  const logits = new Float32Array(area + 1)
  const ownership = new Float32Array(area)
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const sxy = symIndex(x, y, size, sym)
      logits[y * size + x] = ws.symLogits[sxy]!
      ownership[y * size + x] = Math.tanh(ws.symOwn[sxy]!)
    }
  logits[area] = ws.symLogits[area]!
  return { logits, win, lead, ownership }
}
