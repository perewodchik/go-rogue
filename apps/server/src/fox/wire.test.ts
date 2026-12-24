import { randomBytes } from 'node:crypto'
import { expect, test } from 'vitest'
import { adler32, FrameReader, packFrame } from './frames.ts'
import { encode, Message } from './wire.ts'

const hex = (text: string) => Buffer.from(text.replaceAll(' ', ''), 'hex')

test('числа и строки пишутся как в описании protobuf', () => {
  expect(encode({ 1: 150 })).toEqual(hex('08 96 01'))
  expect(encode({ 2: 'testing' })).toEqual(hex('12 07 74 65 73 74 69 6e 67'))
  expect(encode({ 3: { 1: 150 } })).toEqual(hex('1a 03 08 96 01'))
  expect(encode({ 1: -1, 2: true, 3: false })).toEqual(hex('08 ff ff ff ff ff ff ff ff ff 01 10 01 18 00'))
})

test('читает то, что прислали', () => {
  const inner = encode({ 1: 7 })
  const bytes = Buffer.concat([
    encode({ 1: -60, 2: 1_792_464_130_030_032_971n, 3: '昵称', 4: inner }),
    encode({ 4: { 1: 8 } }),
    hex('2d 00 00 c0 3f'),
  ])
  const message = new Message(bytes)
  expect(message.signed(1)).toBe(-60)
  expect(message.id(2)).toBe('1792464130030032971')
  expect(message.text(3)).toBe('昵称')
  expect(message.all(4).map((one) => one.number(1))).toEqual([7, 8])
  expect(message.float(5)).toBe(1.5)
  expect([message.has(9), message.number(9), message.text(9), message.all(9)]).toEqual([false, 0, '', []])
})

test('обрывок и неизвестный вид поля это ошибка, а не зависание', () => {
  for (const bad of ['08', '12 05 61', '0b', '08 ff ff ff ff ff ff ff ff ff ff ff'])
    expect(() => new Message(hex(bad)), bad).toThrow()
})

test('сумма adler32', () => expect(adler32(Buffer.from('Wikipedia'))).toBe(0x11e60398))

test('кадры собираются из любых кусков, длинные тоже', () => {
  const frames = [
    { type: 2005, body: Buffer.from('a') },
    { type: 26200, body: Buffer.alloc(5000, 7) },
    { type: 1, body: randomBytes(50_000) },
    { type: 65535, body: Buffer.alloc(0) },
  ]
  const bytes = Buffer.concat(frames.map(packFrame))
  // Повторы сжимаются, а длина больше 32 766 пишется иначе.
  expect(bytes.length).toBeLessThan(50_200)
  for (const size of [1, 3, 1000, bytes.length]) {
    const reader = new FrameReader()
    const got = []
    for (let at = 0; at < bytes.length; at += size) got.push(...reader.push(bytes.subarray(at, at + size)))
    expect(got).toEqual(frames)
  }
})

test('испорченный кадр не проходит', () => {
  const good = packFrame({ type: 5, body: Buffer.from('abc') })
  const broken = Buffer.from(good)
  broken[4]! ^= 1
  expect(() => new FrameReader().push(broken)).toThrow('повреждён')
  expect(() => new FrameReader().push(hex('80 00 00'))).toThrow('длина')
  expect(() => new FrameReader().push(hex('00 03 00'))).toThrow('длина')
})
