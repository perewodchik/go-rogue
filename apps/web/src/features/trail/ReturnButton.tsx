import { type District, districts } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { Button, cx } from '@tropa/ui'
import { type RefObject, useEffect, useState } from 'react'
import { type NextStop, stepTitle } from '../../model/index.ts'
import { nowStone } from './gaze.ts'
import styles from './ReturnButton.module.css'

/** Стрелка к следующему шагу: видна, пока он за краем экрана или в другом районе. */
export function ReturnButton(props: {
  root: RefObject<HTMLElement | null>
  next: NextStop
  here: District
  onReturn(): void
}) {
  const { root, next, here, onReturn } = props
  const { t } = useI18n()
  const [view, setView] = useState({ hidden: true, up: false })
  useEffect(() => {
    const page = root.current!.closest('main')!
    const watch = () => {
      const stone = nowStone(page)?.querySelector('button')?.getBoundingClientRect()
      const middle = stone && stone.top + stone.height / 2
      const menu = parseFloat(getComputedStyle(page).getPropertyValue('--top'))
      const { top, bottom } = page.getBoundingClientRect()
      const hidden = middle !== undefined && middle > top + menu && middle < bottom
      // Шаг в другом районе: пройденные районы выше по дороге.
      const up =
        middle === undefined
          ? districts.indexOf(here) > districts.indexOf(next.district)
          : middle <= top + menu
      setView((old) => (old.hidden === hidden && old.up === up ? old : { hidden, up }))
    }
    watch()
    const frame = requestAnimationFrame(watch)
    page.addEventListener('scroll', watch)
    return () => {
      cancelAnimationFrame(frame)
      page.removeEventListener('scroll', watch)
    }
  }, [root, next, here])
  const title = t(next.kind === 'step' ? stepTitle(next.step) : next.branch.title)
  return (
    <Button
      variant="primary"
      icon="down"
      hidden={view.hidden}
      className={cx(styles['return'], view.up && styles['up'])}
      aria-label={title}
      title={title}
      onClick={onReturn}
    />
  )
}
