// Один ряд кнопок: главное на виду, остальное в «Ещё». Вопрос или прицел занимают тот же ряд.
import { useI18n } from '@tropa/i18n'
import { Button, cx, Icon, type IconName } from '@tropa/ui'
import type { ReactNode } from 'react'
import styles from './Keys.module.css'
import type { StageAction, StageAsk } from './types.ts'

interface KeysProps {
  actions: readonly StageAction[]
  isMenuOpen: boolean
  onMenu(): void
  /** «Ещё» раскрывается прямо над своей кнопкой. */
  menu: ReactNode
}
export function Keys({ actions, isMenuOpen, onMenu, menu }: KeysProps) {
  const { t } = useI18n()
  return (
    <div className={styles['keys']}>
      <Key icon="more" label={t('Ещё')} expanded={isMenuOpen} onClick={onMenu} />
      {menu}
      {actions.map(({ id, icon, label, about, href, left, badge, disabled, press }) =>
        href ? (
          <a key={id} href={href} target="_blank" rel="noopener" title={about}>
            <Icon name={icon} />
            <span>{label}</span>
          </a>
        ) : (
          <Key key={id} {...{ icon, label, about, left, badge, disabled }} onClick={press} />
        ),
      )}
    </div>
  )
}

interface KeyProps {
  icon: IconName
  label: string
  about?: string
  left?: StageAction['left'] | undefined
  badge?: number | undefined
  disabled?: boolean | undefined
  expanded?: boolean
  onClick(): void
}
function Key({ icon, label, about, left, badge, disabled, expanded, onClick }: KeyProps) {
  const { t } = useI18n()
  return (
    <button
      type="button"
      title={about}
      disabled={disabled}
      aria-label={badge ? `${label}. ${t('Новых сообщений: {n}', { n: badge })}` : undefined}
      aria-expanded={expanded}
      onClick={onClick}
    >
      <span className={styles['icon']}>
        <Icon name={icon} />
        {!!badge && <strong>{badge}</strong>}
      </span>
      <span>{label}</span>
      {left && <Left {...left} />}
    </button>
  )
}

const Left = ({ count, of }: { count: number; of: number }) => (
  <i aria-hidden="true">
    {Array.from({ length: of }, (_, i) => (
      <b key={i} className={cx(i >= count && styles['gone'])} />
    ))}
  </i>
)

interface AskProps {
  ask: StageAsk
}
/** Точно ли. Сам вопрос написан строкой выше. */
export const Ask = ({ ask: { yes, no, isBusy, isAnswered, onYes, onNo } }: AskProps) => (
  <div className={styles['choice']}>
    <Button disabled={isBusy} onClick={onNo}>
      {no}
    </Button>
    <Button variant="primary" disabled={isBusy || isAnswered} onClick={onYes} data-main>
      {yes}
    </Button>
  </div>
)

/** Кнопки подсчёта и итога: рядом, одного размера. */
export const StageKeys = ({ children }: { children: ReactNode }) => (
  <div className={styles['choice']}>{children}</div>
)
