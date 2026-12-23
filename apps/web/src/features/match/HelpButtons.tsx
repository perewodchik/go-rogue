import { useI18n } from '@tropa/i18n'
import { cx, Icon } from '@tropa/ui'
import { FULL_HELP, type Help, type HelpKind } from './game.ts'
import styles from './HelpButtons.module.css'
import type { PlayCard } from './match.ts'

export interface HelpButtonsProps {
  card: PlayCard
  help: Help
  onPress(kind: HelpKind): void
}

/** Чай, песок и веер: что делает каждый и сколько раз ещё можно. */
export function HelpButtons({ card, help, onPress }: HelpButtonsProps) {
  const { t } = useI18n()
  const all: { kind: HelpKind; name: string; about: string }[] = [
    { kind: 'tea', name: t('Чай'), about: t('Показать ход') },
    { kind: 'sand', name: t('Песок'), about: t('Ход назад') },
    { kind: 'fan', name: t('Веер'), about: t('Оценить счёт') },
  ]
  return (
    <div className={styles['help']}>
      {all.map(({ kind, name, about }) => {
        const left = help[kind]
        if (left === undefined) return null
        const useless = !left || (kind === 'sand' && !card.canTakeBack)
        return (
          <button
            key={kind}
            type="button"
            className={cx(useless && styles['off'])}
            disabled={card.busy || useless}
            onClick={() => onPress(kind)}
          >
            <Icon name={kind} />
            <b>{name}</b>
            <small>{about}</small>
            <Left count={left} />
          </button>
        )
      })}
    </div>
  )
}

const Left = ({ count }: { count: number }) => (
  <i aria-hidden="true">
    {Array.from({ length: FULL_HELP }, (_, i) => (
      <b key={i} className={cx(i >= count && styles['gone'])} />
    ))}
  </i>
)
