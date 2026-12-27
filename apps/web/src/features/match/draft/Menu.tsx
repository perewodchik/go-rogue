import { cx, Icon } from '@tropa/ui'
import { useEffect, useRef } from 'react'
import { useEscape } from '../../../nav/index.ts'
import type { Action } from './actions.ts'
import styles from './Menu.module.css'

interface MenuProps {
  actions: readonly Action[]
  terms: readonly string[]
  onClose(): void
}
/** «Ещё»: редкие действия со словами о том, что они делают, и условия партии. */
export function Menu({ actions, terms, onClose }: MenuProps) {
  const menu = useRef<HTMLDivElement>(null)
  useEscape(onClose)
  useEffect(() => menu.current!.focus({ preventScroll: true }), [])
  return (
    <>
      <div className={styles['veil']} onClick={onClose} />
      <div ref={menu} className={styles['menu']} role="dialog" aria-label="Ещё" tabIndex={-1}>
        {actions.map(({ id, icon, label, about, isGrave, disabled, press }) => (
          <button
            key={id}
            type="button"
            className={cx(isGrave && styles['grave'])}
            disabled={disabled}
            onClick={() => {
              onClose()
              press()
            }}
          >
            <Icon name={icon} />
            <span>
              <b>{label}</b>
              <small>{about}</small>
            </span>
          </button>
        ))}
        <p>{terms.join(' · ')}</p>
      </div>
    </>
  )
}
