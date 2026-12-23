import { cx } from '../cx.ts'
import { moveByArrows } from './arrow-keys.ts'
import styles from './Tabs.module.css'

export interface TabsProps<Id extends string> {
  label: string
  tabs: readonly { id: Id; label: string }[]
  active: Id
  onChange(id: NoInfer<Id>): void
  className?: string
}

/** Разделы внутри страницы. */
export function Tabs<Id extends string>({ label, tabs, active, onChange, className }: TabsProps<Id>) {
  return (
    <div className={cx(styles['tabs'], className)} role="tablist" aria-label={label} onKeyDown={moveByArrows}>
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={tab.id === active}
          onClick={() => onChange(tab.id)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  )
}
