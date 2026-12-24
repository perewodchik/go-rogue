import { useMemo } from 'react'
import { nextAdvice, useSaved } from '../../model/index.ts'
import { NextTopic } from './NextTopic.tsx'

/** Один совет для обзора аккаунта: тот же, что на вкладке «Навыки». */
export function SkillsAdvice() {
  const state = useSaved()
  return <NextTopic advice={useMemo(() => nextAdvice(state, Date.now()), [state])} />
}
