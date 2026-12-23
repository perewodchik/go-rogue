// Пароль хранится отпечатком scrypt с солью.
import { randomBytes, scrypt, type ScryptOptions, timingSafeEqual } from 'node:crypto'
import { Fault, need } from '../fault.ts'

const COST = { N: 32768, r: 8, p: 1 }
const LENGTH = 32

const WEAK = new Set(
  `12345678 123456789 1234567890 87654321 password password1 qwertyui qwerty123 qwertyuiop
  йцукенгш пароль12 пароль123 11111111 00000000 iloveyou abcd1234 1q2w3e4r`.split(/\s+/),
)

const normalize = (password: string) => password.normalize('NFKC')

function derive(password: string, salt: Buffer, length: number, options: ScryptOptions): Promise<Buffer> {
  return new Promise((done, fail) =>
    scrypt(normalize(password), salt, length, options, (error, key) => (error ? fail(error) : done(key))),
  )
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16)
  const { N, r, p } = COST
  const key = await derive(password, salt, LENGTH, { ...COST, maxmem: 256 * N * r })
  return ['scrypt', N, r, p, salt.toString('base64'), key.toString('base64')].join('$')
}

export async function checkPassword(password: string, saved: string): Promise<boolean> {
  const [, N, r, p, salt, key] = saved.split('$')
  const want = Buffer.from(key!, 'base64')
  const cost = { N: Number(N), r: Number(r), p: Number(p) }
  const got = await derive(password, Buffer.from(salt!, 'base64'), want.length, {
    ...cost,
    maxmem: 256 * cost.N * cost.r,
  })
  return timingSafeEqual(got, want)
}

export function requireGoodPassword(password: unknown, login = ''): asserts password is string {
  need(typeof password === 'string' && [...normalize(password)].length >= 8, 'password_short')
  need(password.length <= 200, 'password_long')
  const lower = normalize(password).toLowerCase()
  if (WEAK.has(lower) || lower === login.toLowerCase() || new Set(lower).size < 3)
    throw new Fault('password_weak')
}
