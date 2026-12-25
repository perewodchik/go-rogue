// Присланные события проверяем и подрезаем: слать их может кто угодно.
import type { JourneyStep, NewSteps, StepData } from '@tropa/protocol'
import { cleanLine } from '../clean.ts'
import { need } from '../fault.ts'
import type { Untrusted } from '../http/messages.ts'

export const MOST_STEPS = 100
const ID = /^[a-z0-9]{8,32}$/
const NAME = /^[a-z-]{2,24}$/
const MOST_FIELDS = 24
/** Запись партии 19×19 целиком. */
const LONGEST = 2400

function readData(data: unknown): StepData {
  if (!data || typeof data !== 'object') return {}
  const fields = Object.entries(data).slice(0, MOST_FIELDS)
  return Object.fromEntries(
    fields.flatMap(([key, value]: [string, unknown]): [string, StepData[string]][] => {
      const name = cleanLine(key, 24)
      if (typeof value === 'string') return [[name, cleanLine(value, LONGEST)]]
      const isPlain = value === null || typeof value === 'boolean' || Number.isFinite(value)
      return isPlain ? [[name, value as number | boolean | null]] : []
    }),
  )
}

function readStep(step: unknown): JourneyStep[] {
  const { at, name, page, data } = (step ?? {}) as Untrusted<JourneyStep>
  if (!Number.isSafeInteger(at) || typeof name !== 'string' || !NAME.test(name)) return []
  return [{ at: at as number, name, page: cleanLine(page, 120), data: readData(data) }]
}

export function readSteps({ visit, device, info, steps }: Untrusted<NewSteps>): NewSteps {
  need(typeof visit === 'string' && ID.test(visit), 'type')
  need(typeof device === 'string' && ID.test(device), 'type')
  need(Array.isArray(steps) && steps.length <= MOST_STEPS, 'type')
  return { visit, device, info: readData(info), steps: steps.flatMap(readStep) }
}
