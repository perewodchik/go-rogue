import { useI18n } from '@tropa/i18n'
import { Button } from '@tropa/ui'
import { type KeyboardEvent, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useDraft } from '../core/draft.ts'
import type { DraftShot } from '../core/types.ts'
import { change, undoMark } from '../core/window.ts'
import styles from './Feedback.module.css'
import { focusText } from './focus.ts'
import { fitShot, MarkPad, type PadSize } from './MarkPad.tsx'

const close = () => change({ enlarged: null })

/** Во весь экран: свой снимок с пометками или снимок из списка. */
export function BigShot({ shot }: { shot: 'draft' | { url: string } }) {
  const { t } = useI18n()
  const box = useRef<HTMLDivElement>(null)
  const own = useDraft((draft) => draft.shot)
  const count = useDraft((draft) => draft.marks.length)
  const isOwn = shot === 'draft'
  useEffect(() => {
    box.current!.querySelector<HTMLElement>('[data-main]')!.focus()
    return focusText
  }, [])
  const onKeyDown = (event: KeyboardEvent) => {
    event.stopPropagation()
    if (event.key === 'Escape') close()
    else if (event.key === 'Tab') {
      const buttons = [...box.current!.querySelectorAll('button')]
      const at = buttons.indexOf(document.activeElement as HTMLButtonElement)
      buttons[(at + (event.shiftKey ? buttons.length - 1 : 1)) % buttons.length]?.focus()
    } else return
    event.preventDefault()
  }
  return (
    <div
      ref={box}
      className={styles['big']}
      role="dialog"
      aria-modal="true"
      aria-label={t('Снимок страницы')}
      onKeyDown={onKeyDown}
      onClick={isOwn ? undefined : close}
    >
      {isOwn ? (
        own && <Room shot={own} />
      ) : (
        <div className={styles['room']}>
          <div className={styles['picture']}>
            <img src={shot.url} alt={t('Снимок страницы')} />
          </div>
        </div>
      )}
      <div className={styles['bar']}>
        {isOwn && <span>{t('Обведите место или нажмите на него')}</span>}
        {isOwn && count > 0 && (
          <Button icon="undo" onClick={undoMark}>
            {t('Убрать метку')}
          </Button>
        )}
        <Button variant="primary" data-main onClick={close}>
          {isOwn ? t('Готово') : t('Закрыть')}
        </Button>
      </div>
    </div>
  )
}

function Room({ shot }: { shot: DraftShot }) {
  const room = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState<PadSize | null>(null)
  useLayoutEffect(() => {
    const fit = () => setSize(fitShot(shot, room.current!.clientWidth, room.current!.clientHeight))
    fit()
    addEventListener('resize', fit)
    return () => removeEventListener('resize', fit)
  }, [shot])
  return (
    <div ref={room} className={styles['room']}>
      {size && <MarkPad shot={shot} size={size} />}
    </div>
  )
}
