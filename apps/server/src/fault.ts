import type { ErrorCode } from '@tropa/protocol'

/** Отказ, который увидит браузер. Всё остальное, что вылетело наружу, это ошибка сервера. */
export class Fault extends Error {
  readonly code: ErrorCode
  readonly status: number
  more: Record<string, unknown> | undefined

  constructor(code: ErrorCode, status = 400, more?: Record<string, unknown>) {
    super(code)
    this.code = code
    this.status = status
    this.more = more
  }
}

export function need(
  condition: unknown,
  code: ErrorCode,
  status?: number,
  more?: Record<string, unknown>,
): asserts condition {
  if (!condition) throw new Fault(code, status, more)
}
