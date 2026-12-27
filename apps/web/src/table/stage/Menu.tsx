import { useI18n } from '@tropa/i18n'
import { cx, Icon } from '@tropa/ui'
import { useEffect, useRef } from 'react'
import { useEscape } from '../../nav/index.ts'
import styles from './Menu.module.css'
import type { StageAction } from './types.ts'

interface MenuProps {
  actions: readonly StageAction[]
  terms: readonly string[]
  onClose(): void
}
/** «Ещё»: редкие действия со словами о том, что они делают, и условия партии. */
export function Menu({ actions, terms, onClose }: MenuProps) {
  const { t } = useI18n()
  const menu = useRef<HTMLDivElement>(null)
  useEscape(onClose)
  useEffect(() => menu.current!.focus({ preventScroll: true }), [])
  return (
    <>
      <div className={styles['veil']} onClick={onClose} />
      <div ref={menu} className={styles['menu']} role="dialog" aria-label={t('Ещё')} tabIndex={-1}>
        {actions.map(({ id, icon, label, about, isGrave, disabled, href, press }) =>
          href ? (
            <a key={id} href={href} target="_blank" rel="noopener">
              <Icon name={icon} />
              <span>
                <b>{label}</b>
                <small>{about}</small>
              </span>
            </a>
          ) : (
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
          ),
        )}
        <p>{terms.join(' · ')}</p>
      </div>
    </>
  )
}
