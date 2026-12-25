import type { ManualPage } from '@tropa/content'
import { type RefObject, useEffect } from 'react'
import { markRead } from '../../../model/index.ts'
import { useIsWide } from '../spread/use-is-wide.ts'

/** Прочитано, когда дошли до конца: на развороте до последнего листа, в ленте до последних слов. */
export function useReadAtEnd(
  { id }: ManualPage,
  end: RefObject<HTMLElement | null>,
  isAtLast: boolean,
): void {
  const isWide = useIsWide()
  useEffect(() => {
    const read = () => markRead(`manual/${id}`)
    if (isWide) {
      if (isAtLast) read()
      return
    }
    const watcher = new IntersectionObserver(([entry]) => entry!.isIntersecting && read())
    watcher.observe(end.current!)
    return () => watcher.disconnect()
  }, [id, end, isWide, isAtLast])
}
