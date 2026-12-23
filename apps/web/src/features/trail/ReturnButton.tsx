import { type District, districts } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { Button, cx } from '@tropa/ui'
import { type RefObject, useEffect, useState } from 'react'
import { type RouteStep, stepTitle } from '../../model/index.ts'
import { nowStone } from './gaze.ts'
import styles from './ReturnButton.module.css'

/** Кнопка к текущему шагу, когда он за краем экрана или в другом районе. */
export function ReturnButton(props: {
  root: RefObject<HTMLElement | null>
  step: RouteStep
  here: District
  onReturn(): void
}) {
  const { root, step, here, onReturn } = props
  const { t } = useI18n()
  const [view, setView] = useState({ hidden: true, up: false })
  useEffect(() => {
    const page = root.current!.closest('main')!
    const watch = () => {
      const top = nowStone(page)?.getBoundingClientRect().top
      const ticket = page.querySelector('[data-ticket]')?.getBoundingClientRect().top
      const atGate = ticket !== undefined && ticket < innerHeight - 90
      const inView = top !== undefined && top > 130 && top < innerHeight - 60
      const up = top === undefined ? districts.indexOf(here) > districts.indexOf(step.district) : top < 130
      const hidden = atGate || inView
      setView((old) => (old.hidden === hidden && old.up === up ? old : { hidden, up }))
    }
    watch()
    const frame = requestAnimationFrame(watch)
    page.addEventListener('scroll', watch)
    return () => {
      cancelAnimationFrame(frame)
      page.removeEventListener('scroll', watch)
    }
  }, [root, step, here])
  return (
    <Button
      variant="primary"
      icon="down"
      hidden={view.hidden}
      className={cx(styles['return'], view.up && styles['up'])}
      onClick={onReturn}
    >
      {t(stepTitle(step))}
    </Button>
  )
}
