import { expect, test } from 'vitest'
import { readGolden } from '../../../../../tests/support/golden.ts'
import { mergeSaved } from './merge.ts'
import type { Saved } from './types.ts'

interface Sample {
  a: Saved
  b: Saved | null
  fresher: boolean
  merged: Saved
}
const samples = readGolden<Sample[]>('merge')

test('слияние двух версий на сохранённых примерах', () => {
  for (const { a, b, fresher, merged } of samples) {
    const before = JSON.stringify([a, b])
    expect(mergeSaved(a, b, fresher)).toEqual(merged)
    expect(JSON.stringify([a, b])).toBe(before)
  }
  expect(samples).toHaveLength(22)
})
