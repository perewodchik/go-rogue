import type { District } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { cx, Icon } from '@tropa/ui'
import { type KeyboardEvent, type ReactNode, useEffect, useLayoutEffect, useState } from 'react'
import { useStore } from 'zustand'
import { useSettings } from '../model/index.ts'
import { close, paintAs, useEscape } from '../nav/index.ts'
import { Cheer } from './Cheer.tsx'
import { sitAt } from './current.ts'
import type { Desk } from './desk.ts'
import { LookTray } from './LookTray.tsx'
import { useTableEdge } from './night.ts'
import { SceneHost } from './SceneHost.tsx'
import { OpenLook } from './open-look.ts'
import { OverBoard } from './over-board.ts'
import { useIsPhone } from './use-is-phone.ts'
import { openStudy, type Study } from './study/study.ts'
import styles from './TableScreen.module.css'

export interface TableScreenProps {
  desk: Desk
  /** Чьи стол и цвета, если человек не выбрал свои. */
  district: Pick<District, 'id' | 'scene'>
  /** Подпись выхода. Без неё «На тропу». */
  leaveLabel?: string
  onLeave?(): void
  /** Клавиши экрана: приходят раньше, чем их получит доска. */
  onKey?(event: KeyboardEvent): void
  /**
   * Доска внизу окна. strip: над ней полоса, «Вид» открывает сам экран через useOpenLook.
   * sheet: на телефоне над ней лист, доске остаётся остальное место, см. useRoomAbove.
   */
  low?: 'strip' | 'sheet' | undefined
  /** Урок и задачи: территория видна, даже если в партиях её прячут. */
  teaches?: boolean
  /** Доску можно разобрать: что на ней сейчас. */
  study?: () => Study
  /** Лист. */
  children: ReactNode
}

/** Цвета района, а строка с часами цвета верхнего края стола. */
function usePaint({ id, scene }: TableScreenProps['district']): void {
  const top = useTableEdge(id, scene)
  useLayoutEffect(() => paintAs(id, top), [id, top])
}

function useLandShown({ table }: Desk, teaches = false): void {
  const { land } = useSettings()
  useEffect(() => table.setLandShown(teaches || land), [table, teaches, land])
}

interface CornerProps extends Pick<TableScreenProps, 'study'> {
  hasLook: boolean
  choosing: boolean
  onLook(): void
}
const TURNS: Record<string, 1 | -1> = { ArrowLeft: -1, ArrowRight: 1 }
/** На доске, куда пришли клавишей Tab, стрелки двигают метку. */
const isAiming = (target: Element) =>
  document.body.dataset['keys'] !== undefined && !!target.closest('[role="application"]')

/** Стрелки листают ходы, что бы ни было в фокусе. Поля, «Вид» и окно анализа берут свои стрелки сами. */
function useTurnKeys({ state }: Desk): void {
  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      const { turn } = state.getState().content
      const by = TURNS[event.key]
      const target = event.target as Element
      const isHere = target === document.body || !!target.closest('[data-stage]')
      if (!turn || !by || !isHere || isAiming(target)) return
      if (target.closest('[data-tray], input, textarea')) return
      event.preventDefault()
      event.stopPropagation()
      turn(by)
    }
    addEventListener('keydown', onKey, true)
    return () => removeEventListener('keydown', onKey, true)
  }, [state])
}

/** «Вид» и «Разбор» в углу стола. */
function Corner({ study, hasLook, choosing, onLook }: CornerProps) {
  const { t } = useI18n()
  return (
    <div className={styles['corner']}>
      {hasLook && (
        <button type="button" className={styles['look']} aria-expanded={choosing} onClick={onLook}>
          <Icon name="palette" />
          <span>{t('Вид')}</span>
        </button>
      )}
      {study && !choosing && (
        <button
          type="button"
          className={styles['look']}
          title={t('Открыть анализ')}
          onClick={() => openStudy(study())}
        >
          <Icon name="branch" />
          <span>{t('Анализ')}</span>
        </button>
      )}
    </div>
  )
}

/** Экран со столом: доска и лист рядом, на узком окне лист снизу. */
export function TableScreen(props: TableScreenProps) {
  const { desk, district, leaveLabel, onLeave, onKey, teaches, study, children } = props
  const isPhone = useIsPhone()
  const low = props.low === 'sheet' && !isPhone ? undefined : props.low
  const { t } = useI18n()
  const [choosing, setChoosing] = useState(false)
  const cheers = useStore(desk.state, (state) => state.cheers)
  usePaint(district)
  useLandShown(desk, teaches)
  useTurnKeys(desk)
  useEffect(() => sitAt(desk), [desk])
  const leave = () => {
    desk.leave()
    if (onLeave) onLeave()
    else close()
  }
  useEscape(leave)
  useEscape(choosing ? () => setChoosing(false) : null)
  return (
    <div className={cx(styles['stage'], low && !choosing && styles[low])} data-stage onKeyDownCapture={onKey}>
      {/* Первый щелчок мимо панели закрывает её, а не ставит камень. */}
      <div
        onClickCapture={(event) => {
          if (!choosing) return
          event.stopPropagation()
          setChoosing(false)
        }}
      >
        <SceneHost table={desk.table} home={district.scene} takesFocus />
      </div>
      <button type="button" className={styles['leave']} onClick={leave}>
        <Icon name="leave" />
        <span>{leaveLabel ?? t('На тропу')}</span>
      </button>
      <Corner {...{ study, choosing }} hasLook={low !== 'strip'} onLook={() => setChoosing(!choosing)} />
      {/* В «Виде» стрелки выбирают образец. */}
      {choosing && (
        <div data-tray>
          <LookTray teaches={teaches} onClose={() => setChoosing(false)} />
        </div>
      )}
      <OpenLook value={() => setChoosing(true)}>
        {/* Выбирают вид: доска встаёт на обычное место над лотком, полоса на это время уходит. */}
        <div inert={choosing} hidden={!!low && choosing}>
          <OverBoard value={low === 'sheet'}>{children}</OverBoard>
        </div>
      </OpenLook>
      {cheers > 0 && <Cheer key={cheers} />}
    </div>
  )
}
