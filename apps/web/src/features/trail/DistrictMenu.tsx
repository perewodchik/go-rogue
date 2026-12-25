// Название района это кнопка: под ней список всех районов.
import type { District } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { cx, Icon } from '@tropa/ui'
import { type KeyboardEvent, useEffect, useId, useRef, useState } from 'react'
import type { Saved } from '../../model/index.ts'
import { useEscape } from '../../nav/index.ts'
import { DistrictList } from './DistrictList.tsx'
import type { Travel } from './travel.ts'
import styles from './DistrictMenu.module.css'

export function DistrictMenu({ here, state, onTravel }: { here: District; state: Saved; onTravel: Travel }) {
  const { t } = useI18n()
  const [isOpen, setIsOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const opener = useRef<HTMLButtonElement>(null)
  const id = useId()
  useEscape(
    isOpen
      ? () => {
          setIsOpen(false)
          opener.current?.focus()
        }
      : null,
  )
  useEffect(() => {
    if (!isOpen) return
    root.current!.querySelector<HTMLElement>('[aria-current]')?.focus({ preventScroll: true })
    const onOutside = (event: Event) => {
      if (isAway(event, root.current!)) setIsOpen(false)
    }
    // И щелчок мимо, и Tab за край списка.
    for (const event of OUTSIDE) document.addEventListener(event, onOutside)
    return () => {
      for (const event of OUTSIDE) document.removeEventListener(event, onOutside)
    }
  }, [isOpen])
  const choose = (to: District) => {
    setIsOpen(false)
    if (to === here) opener.current?.focus()
    else onTravel(to)
  }
  return (
    <div ref={root} className={cx(styles['menu'], isOpen && styles['open'])}>
      <h1>
        <button
          ref={opener}
          type="button"
          aria-haspopup="dialog"
          aria-expanded={isOpen}
          aria-controls={isOpen ? id : undefined}
          onClick={() => setIsOpen(!isOpen)}
        >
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
const OUTSIDE = ['pointerdown', 'focusin'] as const

/** iPhone на касание названия отдаёт фокус всей странице. Это не уход: иначе нажатие откроет список снова. */
function isAway({ type, target }: Event, menu: HTMLElement): boolean {
  const place = target as Node
  return !menu.contains(place) && !(type === 'focusin' && place.contains(menu))
}

/** Стрелки ходят по списку, но не выбирают: выбор уводит на другую страницу. */
function walk(event: KeyboardEvent<HTMLElement>): void {
  const buttons = [...event.currentTarget.querySelectorAll('button')]
  const at = buttons.indexOf(event.target as HTMLButtonElement)
  const to = { ArrowUp: at - 1, ArrowDown: at + 1, Home: 0, End: buttons.length - 1 }[event.key]
  if (to === undefined) return
  event.preventDefault()
  buttons[(to + buttons.length) % buttons.length]!.focus()
}
