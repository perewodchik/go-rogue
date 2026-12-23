import { createHash, randomBytes } from 'node:crypto'

/** Случайный ключ для cookie. В базе лежит только его отпечаток. */
export const newKey = (): string => randomBytes(32).toString('base64url')
export const fingerprint = (key: string): string => createHash('sha256').update(key).digest('hex')
/** Свой ключ короткий: длинное не проверяем вовсе. */
export const looksLikeKey = (key: string | undefined): key is string => !!key && key.length <= 100

export const SESSION_DAYS = 90
export const GUEST_DAYS = 365
export const DAY = 864e5
