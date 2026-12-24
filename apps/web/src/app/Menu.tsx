// Меню: перекладина на двух верёвках, поверх неё переброшены полотна. Двигается только длина открытого.
import { i18n, useI18n } from '@tropa/i18n'
import { cx, Icon, type IconName, Portrait } from '@tropa/ui'
import { faceOf, kyuOf, usePlayerName, useSaved } from '../model/index.ts'
import { go, type Route, usePlace } from '../nav/index.ts'
import { isDebug } from '../platform/index.ts'
import { Logo } from './Logo.tsx'
import styles from './Menu.module.css'

interface Tab {
  route: Route
  icon: IconName
  name: string
  /** Чем полотно отличается: wide не помещается на телефоне, dev из неокрашенной ткани. */
  look?: 'wide' | 'dev'
}
const TABS: Tab[] = [
  { route: { screen: 'trail' }, icon: 'trail', name: 'Тропа' },
  { route: { screen: 'book', place: { shelf: 'all' } }, icon: 'book', name: 'Книга' },
  { route: { screen: 'drills' }, icon: 'drills', name: 'Задачи' },
  { route: { screen: 'play' }, icon: 'match', name: 'Партия' },
  { route: { screen: 'studio' }, icon: 'studio', name: 'Мастерская', look: 'wide' },
  // Полотно видит только разработчик: на своём компьютере или с ?debug в адресе.
  ...(isDebug() ? [{ route: { screen: 'dev' }, icon: 'dev', name: 'Разработка', look: 'dev' } as const] : []),
]

/** Как раздел из адреса называется в меню. */
export function sectionName(id: string): string | undefined {
  const names: Record<string, string> = { me: 'Аккаунт', g: 'Партия' }
  const name = TABS.find(({ route }) => route.screen === id)?.name ?? names[id]
  return name && i18n.now.t(name)
}

/** hidden: человек за столом, меню уехало за край. */
export function Menu({ hidden }: { hidden: boolean }) {
  const { t } = useI18n()
  const screen = usePlace((place) => place.route.screen)
  const isHere = (name: Route['screen']) => (name === screen ? 'page' : undefined)
  return (
    <>
      <div className={cx(styles['veil'], hidden && styles['gone'])} />
      <header className={cx(styles['menu'], hidden && styles['away'])} inert={hidden}>
        <button
          type="button"
          className={styles['brand']}
          aria-label={t('Тропа го')}
          onClick={() => go({ screen: 'trail' })}
        >
          <Logo />
          <b>{t('Тропа го')}</b>
        </button>
        <nav className={styles['tabs']} aria-label={t('Разделы')}>
          {TABS.map(({ route, icon, name, look }) => (
            <button
              key={icon}
              type="button"
              className={cx(look && styles[look])}
              aria-label={t(name)}
              aria-current={isHere(route.screen)}
              onClick={() => go(route)}
            >
              <Icon name={icon} />
              <span>{t(name)}</span>
            </button>
          ))}
        </nav>
        <AccountPlate current={isHere('account')} />
      </header>
    </>
  )
}

function AccountPlate({ current }: { current: 'page' | undefined }) {
  const { t } = useI18n()
  const name = usePlayerName()
  const face = useSaved((state) => state.hero.face)
  const kyu = useSaved(kyuOf)
  return (
    <button
      type="button"
      className={styles['plate']}
      aria-label={t('Аккаунт')}
      aria-current={current}
      onClick={() => go({ screen: 'account' })}
    >
      <Portrait {...faceOf(face)} />
      <span>
        {name}
        <small>{t('около {k} кю', { k: kyu })}</small>
      </span>
    </button>
  )
}
