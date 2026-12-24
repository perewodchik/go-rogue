import { useI18n } from '@tropa/i18n'
import { Button, cx } from '@tropa/ui'
import { useLayoutEffect, useRef, useState } from 'react'
import { canShootScreen } from '../../../platform/index.ts'
import { changeDraft, useDraft } from '../core/draft.ts'
import type { DraftShot } from '../core/types.ts'
import { change, shoot, undoMark, useForm } from '../core/window.ts'
import styles from './Feedback.module.css'
import { focusText } from './focus.ts'
import { fitShot, MarkPad, type PadSize } from './MarkPad.tsx'

/** На телефоне фокус поднял бы клавиатуру поверх снимка. */
const isTouch = () => matchMedia('(hover: none)').matches
const shootAndFocus = async (options?: { byBrowser: boolean }) => {
  await shoot(options)
  if (!isTouch()) focusText()
}

export function ShotPart() {
  const { t } = useI18n()
  const shot = useDraft((draft) => draft.shot)
  const { isShooting, isShotFailed } = useForm()
  if (shot) return <Taken shot={shot} />
  return (
    <div className={styles['shot']}>
      <Button wide icon="camera" onClick={() => void shootAndFocus()}>
        <span>{isShooting ? t('Снимаем…') : t('Снять страницу')}</span>
        <kbd>F2</kbd>
      </Button>
      {isShotFailed && (
        <>
          <p className={styles['failed']}>
            {t('Снимок не получился. Опишите словами или снимите через браузер.')}
          </p>
          {canShootScreen() && (
            <Button icon="camera" onClick={() => void shootAndFocus({ byBrowser: true })}>
              {t('Снять через браузер')}
            </Button>
          )}
        </>
      )}
    </div>
  )
}

const MOST_TALL = 300
/** Сколько места в форме занимает всё, кроме снимка. */
const AROUND = 446

/** Широкому снимку вся ширина, высокому половина: рядом с ним кнопки. */
function usePlaceFor(shot: DraftShot) {
  const box = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState<PadSize | null>(null)
  const isTall = shot.h > shot.w
  useLayoutEffect(() => {
    const { clientWidth, parentElement } = box.current!
    const limit = parseFloat(getComputedStyle(parentElement!).maxHeight) || innerHeight - 110
    const room = Math.min(330, Math.max(170, limit - AROUND))
    setSize(isTall ? fitShot(shot, clientWidth * 0.5, MOST_TALL) : fitShot(shot, clientWidth, room))
  }, [shot, isTall])
  return { box, size, isTall }
}

function Taken({ shot }: { shot: DraftShot }) {
  const { t } = useI18n()
  const { box, size, isTall } = usePlaceFor(shot)
  const isShooting = useForm((state) => state.isShooting)
  const count = useDraft((draft) => draft.marks.length)
  const drop = () => {
    changeDraft({ shot: null, marks: [] })
    focusText()
  }
  return (
    <div ref={box} className={cx(styles['shot'], isTall && styles['tall'])}>
      {size && <MarkPad shot={shot} size={size} />}
      <div className={styles['hint']}>
        <p>
          {count ? t('{n} метка|{n} метки|{n} меток', { n: count }) : t('Обведите место или нажмите на него')}
        </p>
        {count > 0 && (
          <Button icon="undo" onClick={undoMark}>
            {t('Убрать метку')}
          </Button>
        )}
      </div>
      <div className={styles['tools']}>
        <Button icon="enlarge" onClick={() => change({ enlarged: 'draft' })}>
          {t('Крупнее')}
        </Button>
        <Button icon="again" onClick={() => void shootAndFocus()}>
          {isShooting ? t('Снимаем…') : t('Переснять')}
        </Button>
        <Button icon="close" onClick={drop}>
          {t('Убрать')}
        </Button>
      </div>
    </div>
  )
}
