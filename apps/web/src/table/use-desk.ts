import { useLayoutEffect, useRef, useState } from 'react'
import { Desk } from './desk.ts'

/** Садится за стол, проигрывает занятие и встаёт, когда экран закрыли. */
export function useDesk(scenario: (desk: Desk) => Promise<void>): Desk | null {
  const first = useRef(scenario)
  const [desk, setDesk] = useState<Desk | null>(null)
  useLayoutEffect(() => {
    const opened = new Desk()
    setDesk(opened)
    void opened.run(first.current)
    return () => opened.leave()
  }, [])
  return desk
}
