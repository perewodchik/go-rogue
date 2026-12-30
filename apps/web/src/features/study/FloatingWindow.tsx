import { useI18n } from '@tropa/i18n'
import { cx, Icon, type IconName } from '@tropa/ui'
import type { CSSProperties, KeyboardEvent, MouseEvent, ReactNode } from 'react'
import { useEscape } from '../../nav/index.ts'
import { closeStudy } from '../../table/index.ts'
import styles from './Frame.module.css'
import { canDock, edgesOf, FOLDED, type Layout } from './place.ts'
import { useOwnFocus } from './use-room.ts'
import { useGlide, useMakeWay, useWindow } from './use-window.ts'

export interface FrameProps {
  /** Что разбирают: на экране этого нет, диктор прочитает. */
  title: string
  /** Высота доски при ширине 1. */
  ratio: number
  onKeyDown(event: KeyboardEvent): void
  body(layout: Layout): ReactNode
}

/** Высота шапки уходит в стили отсюда. */
export const headOf = (height: number) => ({ '--head': `${height}px` }) as CSSProperties

/** Окно на компьютере: летает, встаёт колонкой у края, раскрывается крупно и сворачивается в полоску. */
export function FloatingWindow({ title, ratio, onKeyDown, body }: FrameProps) {
  const { t } = useI18n()
  const frame = useOwnFocus()
  const window = useWindow(ratio)
  const { room, place, layout, box, isHeld, isFolded, target, move, pull, turn } = window
  // Пока окно в руке, Escape возвращает его на место, это делает сама протяжка.
  useEscape(isHeld ? () => {} : closeStudy)
  useGlide(frame, box, isHeld)
  useMakeWay(box, room)
  const onDoubleClick = (event: MouseEvent) => {
    if (!isFolded && !(event.target as Element).closest('button')) turn('full')
  }
  return (
    <>
      {target && (
        <div
          className={styles['target']}
          style={{ left: target.x, top: target.y, width: target.width, height: target.height }}
        />
      )}
      <section
        ref={frame}
        className={cx(styles['window'], isHeld && styles['held'], isFolded && styles['folded'])}
        role="dialog"
        aria-label={t('Анализ')}
        aria-description={title}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        style={{
          ...{ left: box.x, top: box.y, width: box.width, height: box.height },
          ...headOf(isFolded ? FOLDED.height : layout.parts.head),
        }}
      >
        <header className={styles['head']} data-grip onPointerDown={move} onDoubleClick={onDoubleClick}>
          <Title />
          <WindowKeys window={window} />
          <CloseKey />
        </header>
        {!isFolded && body(layout)}
        {!isFolded &&
          edgesOf(place, room).map((edge) => (
            <i key={edge} className={styles['edge']} data-edge={edge} onPointerDown={pull(edge)} />
          ))}
      </section>
    </>
  )
}

/** Свернуть, прикрепить к краю, раскрыть. */
function WindowKeys({ window }: { window: ReturnType<typeof useWindow> }) {
  const { t } = useI18n()
  const { room, place, isFolded, turn, fold, unfold } = window
  if (isFolded) return <HeadKey icon="enlarge" label={t('Развернуть окно')} onPress={unfold} />
  const isFull = place.mode === 'full'
  const isDocked = !place.at && (place.mode === 'left' || place.mode === 'right')
  return (
    <>
      <HeadKey icon="fold" label={t('Свернуть окно')} onPress={fold} />
      {canDock(room) && (
        <HeadKey
          icon="dock"
          label={isDocked ? t('Открепить от края') : t('Прикрепить к краю')}
          isOn={isDocked}
          onPress={() => turn(isDocked ? place.mode : 'right')}
        />
      )}
      <HeadKey
        icon="enlarge"
        label={isFull ? t('Сделать меньше') : t('Во весь экран')}
        isOn={isFull}
        onPress={() => turn('full')}
      />
    </>
  )
}

export function Title() {
  const { t } = useI18n()
  return <h2>{t('Анализ')}</h2>
}

interface HeadKeyProps {
  icon: IconName
  label: string
  isOn?: boolean
  onPress(): void
}
const HeadKey = ({ icon, label, isOn, onPress }: HeadKeyProps) => (
  <button type="button" aria-label={label} title={label} aria-pressed={isOn} onClick={onPress}>
    <Icon name={icon} />
  </button>
)
export function CloseKey() {
  const { t } = useI18n()
  return <HeadKey icon="close" label={t('Закрыть')} onPress={closeStudy} />
}
