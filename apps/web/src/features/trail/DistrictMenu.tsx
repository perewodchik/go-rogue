// Название района это кнопка: под ней список всех районов.
import type { District } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { cx, Icon } from '@tropa/ui'
import { type KeyboardEvent, useEffect } from 'react'
import type { Saved } from '../../model/index.ts'
import { DistrictList } from './DistrictList.tsx'
import type { Travel } from './travel.ts'
import { usePopover } from './use-popover.ts'
import styles from './DistrictMenu.module.css'

export function DistrictMenu({ here, state, onTravel }: { here: District; state: Saved; onTravel: Travel }) {
  const { t } = useI18n()
  const { isOpen, setIsOpen, root, opener, id, button } = usePopover()
  useEffect(() => {
    if (isOpen) root.current!.querySelector<HTMLElement>('[aria-current]')?.focus({ preventScroll: true })
  }, [isOpen, root])
  const choose = (to: District) => {
    setIsOpen(false)
    if (to === here) opener.current?.focus()
    else onTravel(to)
  }
  return (
    <div ref={root} className={cx(styles['menu'], isOpen && styles['open'])}>
      <h1>
        <button {...button}>
          {t(here.name)}
          <Chevron />
        </button>
      </h1>
      {isOpen && (
        <div
          id={id}
          role="dialog"
          aria-label={t('Дорога в столицу')}
          className={styles['list']}
          onKeyDown={walk}
        >
          <DistrictList here={here} state={state} onTravel={choose} />
        </div>
      )}
    </div>
  )
}
const Chevron = () => (
  <i>
    <Icon name="next" />
  </i>
)
/** Стрелки ходят по списку, но не выбирают: выбор уводит на другую страницу. */
function walk(event: KeyboardEvent<HTMLElement>): void {
  const buttons = [...event.currentTarget.querySelectorAll('button')]
  const at = buttons.indexOf(event.target as HTMLButtonElement)
  const to = { ArrowUp: at - 1, ArrowDown: at + 1, Home: 0, End: buttons.length - 1 }[event.key]
  if (to === undefined) return
  event.preventDefault()
  buttons[(to + buttons.length) % buttons.length]!.focus()
}
