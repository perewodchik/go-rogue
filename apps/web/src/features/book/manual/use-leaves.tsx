// Сколько разворотов займёт каждая глава.
// Раскладываем все сразу, невидимо и без досок, и помним для этого окна.
import type { Manual, ManualPage } from '@tropa/content'
import { type Translator, useI18n } from '@tropa/i18n'
import { cx } from '@tropa/ui'
import { type ReactNode, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { Saved } from '../../../model/index.ts'
import { MovePlayer } from '../player/MovePlayer.ts'
import { Chapter } from './Chapter.tsx'
import type { Leaves } from './numbers.ts'
import { practiceOf } from './practice.ts'
import { blocksOf } from './reading.ts'
import parts from './ManualPage.module.css'
import styles from './ReadingPage.module.css'
import { countLeaves, measure } from './use-pages.ts'

/** Окно тянут за край: считаем, когда его отпустили. */
const QUIET = 200

let known: { key: string; leaves: Leaves } | null = null

/** ruler стоит в книге на месте страниц: у него их размер. */
export function useLeaves(
  manual: Manual,
  state: Saved,
  isWide: boolean,
): { leaves: Leaves | null; ruler: ReactNode } {
  const i18n = useI18n()
  const place = useRef<HTMLDivElement>(null)
  const [leaves, setLeaves] = useState(() => known?.leaves ?? null)
  const [asked, setAsked] = useState('')
  const words = useMemo(() => wordsOf(manual, state, i18n), [manual, state, i18n])
  useLayoutEffect(() => {
    const node = place.current
    if (!node) return
    const look = () => {
      if (!node.clientHeight) return
      const fonts = [...document.fonts].filter(({ status }) => status === 'loaded').length
      const key = [node.clientWidth, node.clientHeight, fonts, words].join('/')
      if (known?.key === key) setLeaves(known.leaves)
      else setAsked(key)
    }
    look()
    let timer = 0
    const watcher = new ResizeObserver(() => {
      clearTimeout(timer)
      timer = window.setTimeout(look, QUIET)
    })
    watcher.observe(node)
    void document.fonts.ready.then(look)
    return () => {
      clearTimeout(timer)
      watcher.disconnect()
    }
  }, [words, isWide])
  const count = (leaves: Leaves) => {
    known = { key: asked, leaves }
    setLeaves(leaves)
    setAsked('')
  }
  return {
    leaves,
    ruler: isWide && (
      <div ref={place} className={styles['ruler']} aria-hidden="true">
        {asked && <Sketches key={asked} pages={manual.pages} state={state} onCount={count} />}
      </div>
    ),
  }
}
/** Язык и слова «Попробовать»: они меняются, когда открылся новый урок. */
const wordsOf = ({ pages }: Manual, state: Saved, i18n: Translator): string =>
  JSON.stringify([
    i18n.lang,
    pages.map((page) => practiceOf(page, state, i18n).map(({ about, activity }) => [about, !!activity])),
  ])

interface SketchesProps {
  pages: ManualPage[]
  state: Saved
  onCount(leaves: Leaves): void
}
function Sketches({ pages, state, onCount }: SketchesProps) {
  const all = useRef<HTMLDivElement>(null)
  const [chapters] = useState(() =>
    pages.map((page) => {
      const blocks = blocksOf(page)
      return {
        page,
        blocks,
        players: blocks.map(({ diagram }) => (diagram ? new MovePlayer(diagram) : null)),
      }
    }),
  )
  useLayoutEffect(() => {
    const flows = [...all.current!.querySelectorAll<HTMLElement>('[data-sketch]')]
    // Сначала меряем всё, потом считаем: браузер раскладывает страницу один раз.
    const measured = flows.map(measure)
    onCount(new Map(measured.map((flow, i) => [pages[i]!.id, countLeaves(flow)])))
  }, [])
  return (
    <div ref={all}>
      {chapters.map(({ page, ...chapter }) => (
        <article
          key={page.id}
          className={cx(parts['root'], styles['root'], styles['article'], styles['sketch'])}
        >
          <div className={styles['window']}>
            <div className={styles['flow']} data-sketch>
              <Chapter page={page} state={state} {...chapter} isSketch />
            </div>
          </div>
        </article>
      ))}
    </div>
  )
}
