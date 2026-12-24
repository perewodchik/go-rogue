// Какой зал выбран. Помним его: в следующий раз искать будут там же.
import type { FoxHall } from '@tropa/protocol'
import { create } from 'zustand'
import { readJson, writeJson } from '../../../platform/index.ts'

const KEY = 'tropa.fox'
const useKept = create<{ hall: number | null }>()(() => ({
  hall: readJson<{ hall?: number }>(KEY)?.hall ?? null,
}))
export function chooseHall({ id }: FoxHall): void {
  useKept.setState({ hall: id })
  writeJson(KEY, { hall: id })
}
/** Пока не выбирали: самая маленькая доска, на ней партия короче. */
export function useHall(halls: readonly FoxHall[]): FoxHall | undefined {
  const { hall } = useKept()
  return halls.find(({ id }) => id === hall) ?? halls[0]
}
/** Другая доска: темп стараемся сохранить. */
export function hallFor(halls: readonly FoxHall[], n: number, like: FoxHall): FoxHall | undefined {
  const same = halls.filter((hall) => hall.n === n)
  return same.toSorted((a, b) => Math.abs(a.main - like.main) - Math.abs(b.main - like.main))[0]
}
