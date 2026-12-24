// Какой шаг страницы открыт и что при этом показывает доска.
import type { ManualPage } from '@tropa/content'
import { useEffect, useRef, useState } from 'react'
import { markRead, setBookmark } from '../../../model/index.ts'
import { prefersCalm } from '../../../platform/index.ts'
import { MovePlayer } from '../player/MovePlayer.ts'
import { useMoveKeys } from '../player/use-move-keys.ts'
import type { LessonItem } from './lesson-items.ts'

/** Сначала страница раскрывается, потом доска показывает ходы. */
const FIRST_PAUSE = 1100
const PAUSE = 700

export function useLesson(page: ManualPage, items: LessonItem[]) {
  const [current, setCurrent] = useState(0)
  const [player] = useState(() => (items[0]!.diagram ? new MovePlayer(items[0]!.diagram) : null))
  const seen = useRef(new Set([0]))
  useEffect(() => {
    setBookmark({ last: 'manual', page: page.id })
    if (!prefersCalm()) void player?.play(FIRST_PAUSE)
    return () => player?.stop()
  }, [page, player])
  useEffect(() => {
    if (current >= page.steps.length - 1) markRead(`manual/${page.id}`)
  }, [page, current])

  /** atEnd: вернулись стрелкой назад, доска стоит на последнем ходе. */
  const pick = (next: number, atEnd = false) => {
    const item = items[next]
    if (!item || next === current) return
    setCurrent(next)
    const isKnown = seen.current.has(next) || atEnd
    seen.current.add(next)
    if (!player || !item.diagram || (player.diagram === item.diagram && !item.own)) return
    player.show(item.diagram, isKnown ? 'end' : 0)
    if (!isKnown && !prefersCalm()) void player.play(PAUSE)
  }
  useMoveKeys(
    () => player,
    (by) => pick(current + by, by < 0),
  )
  return { current, player, pick }
}
