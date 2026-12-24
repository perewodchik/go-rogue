// Сообщения Fox записаны в protobuf. Описаний полей у них не взять, поэтому поля читаются по номерам.
export type Value = number | bigint | boolean | string | Uint8Array | Fields
export interface Fields {
  readonly [field: number]: Value
}

const VARINT = 0
const FIXED64 = 1
const BYTES = 2
const FIXED32 = 5

export function encode(fields: Fields): Buffer {
  const parts: Uint8Array[] = []
  for (const [name, value] of Object.entries(fields) as [string, Value][]) {
    const tag = Number(name) << 3
    if (typeof value !== 'string' && typeof value !== 'object') {
      parts.push(varint(tag | VARINT), varint(value))
      continue
    }
    const body = bodyOf(value)
    parts.push(varint(tag | BYTES), varint(body.length), body)
  }
  return Buffer.concat(parts)
}
const bodyOf = (value: string | Uint8Array | Fields): Uint8Array =>
  typeof value === 'string'
    ? Buffer.from(value)
    : value instanceof Uint8Array
      ? value
      : encode(value as Fields)

function varint(value: number | bigint | boolean): Buffer {
  let left = BigInt.asUintN(64, BigInt(value))
  const bytes: number[] = []
  do {
    const low = Number(left & 0x7fn)
    left >>= 7n
    bytes.push(left ? low | 0x80 : low)
  } while (left)
  return Buffer.from(bytes)
}

const EMPTY = Buffer.alloc(0)

/** Прочитанное сообщение. Чего в нём нет, то читается как ноль или пустота, так принято в protobuf. */
export class Message {
  private readonly fields = new Map<number, (bigint | Buffer)[]>()

  constructor(bytes: Buffer = EMPTY) {
    let at = 0
    const need = (count: number) => {
      if (at + count > bytes.length) throw new Error('Сообщение Fox обрывается')
      return (at += count) - count
    }
    const readVarint = () => {
      let value = 0n
      for (let shift = 0n; shift < 70n; shift += 7n) {
        const byte = bytes[need(1)]!
        value |= BigInt(byte & 0x7f) << shift
        if (byte < 0x80) return BigInt.asUintN(64, value)
      }
      throw new Error('Слишком длинное число от Fox')
    }
    while (at < bytes.length) {
      const tag = Number(readVarint())
      const kind = tag & 7
      if (kind === VARINT) this.keep(tag >>> 3, readVarint())
      else if (kind === FIXED64) this.keep(tag >>> 3, bytes.readBigUInt64LE(need(8)))
      else if (kind === FIXED32) this.keep(tag >>> 3, BigInt(bytes.readUInt32LE(need(4))))
      else if (kind === BYTES) {
        const length = Number(readVarint())
        const start = need(length)
        this.keep(tag >>> 3, bytes.subarray(start, start + length))
      } else throw new Error(`Неизвестный вид поля Fox: ${kind}`)
    }
  }
  private keep(field: number, value: bigint | Buffer): void {
    const known = this.fields.get(field)
    if (known) known.push(value)
    else this.fields.set(field, [value])
  }
  private last(field: number): bigint | Buffer | undefined {
    return this.fields.get(field)?.at(-1)
  }

  has(field: number): boolean {
    return this.fields.has(field)
  }
  number(field: number): number {
    const value = this.last(field)
    return typeof value === 'bigint' ? Number(value) : 0
  }
  /** Число со знаком. */
  signed(field: number): number {
    const value = this.last(field)
    return typeof value === 'bigint' ? Number(BigInt.asIntN(32, value)) : 0
  }
  /** Дробь, записанная четырьмя байтами. */
  float(field: number): number {
    const bits = Buffer.alloc(4)
    bits.writeUInt32LE(this.number(field) >>> 0)
    return bits.readFloatLE()
  }
  /** Номер, который не помещается в обычное число. */
  id(field: number): string {
    const value = this.last(field)
    return typeof value === 'bigint' ? String(value) : ''
  }
  bytes(field: number): Buffer {
    const value = this.last(field)
    return Buffer.isBuffer(value) ? value : EMPTY
  }
  text(field: number): string {
    return this.bytes(field).toString('utf8')
  }
  one(field: number): Message {
    return new Message(this.bytes(field))
  }
  all(field: number): Message[] {
    return (this.fields.get(field) ?? [])
      .filter((part) => Buffer.isBuffer(part))
      .map((part) => new Message(part))
  }
}
