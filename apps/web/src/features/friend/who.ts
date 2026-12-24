// Кем человек представляется на сервере.
import type { Introduction } from '@tropa/protocol'
import { chosenName, getSaved, getUser, setHero } from '../../model/index.ts'

const LONGEST = 24
/** Имя гостя запоминаем: в другой раз вписывать не придётся. */
export function introduce(typed: string): Introduction {
  const name = typed.trim().slice(0, LONGEST)
  if (getUser()) return greeting()
  if (name && name !== getSaved().hero.name) setHero({ name })
  return { name, face: getSaved().hero.face }
}
export const greeting = (): Introduction => ({ name: chosenName(), face: getSaved().hero.face })
