import { cx } from '@tropa/ui'
import { type CSSProperties, useLayoutEffect, useRef } from 'react'
import type { linkTo } from '../links.ts'
import styles from './Spread.module.css'

export interface BookTab {
  name: string
  link: ReturnType<typeof linkTo>
  /** Свой цвет закладки и надписи на нём. Нет: цвет книги. */
  colors?: { cloth: string; ink: string }
  /** До этой главы ещё не дошли. */
  isFar?: boolean
}

/** Закладки частей книги. На узком экране это лента, открытая закладка в ней всегда видна. */
export function BookTabs({ label, tabs, now }: { label: string; tabs: BookTab[]; now: number }) {
  const ribbon = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const strip = ribbon.current!
    const tab = strip.children[now] as HTMLElement
    strip.scrollLeft = tab.offsetLeft - (strip.clientWidth - tab.offsetWidth) / 2
  }, [now])
  return (
    <nav ref={ribbon} className={styles['tabs']} aria-label={label}>
      {tabs.map(({ name, link, colors, isFar }, i) => (
        <a
          key={name}
          {...link}
          className={cx(styles['tab'], isFar && styles['far'])}
          style={colors && ({ '--tab': colors.cloth, '--tab-ink': colors.ink } as CSSProperties)}
          aria-current={i === now || undefined}
        >
          {name}
        </a>
      ))}
    </nav>
  )
}
