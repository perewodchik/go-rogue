import type { FoxFlaw } from '@tropa/protocol'
import { useState } from 'react'
import { errorText } from '../../../platform/index.ts'
import { flawText } from '../core/words.ts'

/** Просьба к серверу и предупреждение: не приняли её или прошлый вход кончился плохо. */
export function useAsk(flaw: FoxFlaw | null) {
  const [isAsking, setAsking] = useState(false)
  const [fault, setFault] = useState('')
  const ask = async (work: () => Promise<unknown>) => {
    setFault('')
    setAsking(true)
    await work().catch((error: unknown) => setFault(errorText(error)))
    setAsking(false)
  }
  // Про неверный пароль говорит само поле.
  return { isAsking, ask, warning: fault || (flaw && flaw !== 'password' ? flawText(flaw) : '') }
}
