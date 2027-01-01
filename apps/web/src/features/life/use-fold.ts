// Какие сотни раскрыты. Сами открываем ту, где следующая нерешённая. Выбор человека помнит браузер.
import { useState } from 'react'
import { useSaved } from '../../model/index.ts'
import { readJson, writeJson } from '../../platform/index.ts'
import { isWhole, type LifeSet, nextLife, sets } from './sets.ts'

const KEY = 'tropa.life.open'
type Chosen = Record<string, boolean>
const chosenNow = () => readJson<Chosen>(KEY) ?? {}

export function useFold(set: LifeSet) {
  const state = useSaved()
  const { book, n } = set[0]!
  const id = `${book}/${n}`
  const [chosen, setChosen] = useState(() => chosenNow()[id])
  // Решено всё: открыта первая.
  const next = nextLife(state, book) ?? sets[book][0]![0]!
  /** Единственную таблицу сборника не сворачивают. */
  const canFold = !isWhole(set[0]!)
  const isOpen = !canFold || (chosen ?? set.includes(next))
  const toggle = () => {
    writeJson(KEY, { ...chosenNow(), [id]: !isOpen })
    setChosen(!isOpen)
  }
  return { canFold, isOpen, toggle }
}
