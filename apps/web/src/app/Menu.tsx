// Меню: перекладина на двух верёвках, поверх неё переброшены полотна. Двигается только длина открытого.
import { i18n, useI18n } from '@tropa/i18n'
import { cx, Icon, type IconName, Portrait } from '@tropa/ui'
import { faceOf, kyuOf, useAccount, usePlayerName, useSaved } from '../model/index.ts'
import { getPlace, go, returnToTrail, type Route, usePlace } from '../nav/index.ts'
import { useDebug } from '../platform/index.ts'
import { Logo } from './Logo.tsx'
import { isOnTrial } from './on-trial.tsx'
import styles from './Menu.module.css'

interface Tab {
  route: Route
  icon: IconName
  name: string
  /** Из неокрашенной ткани: полотно не для игроков. */
  isDev?: boolean
}
const TABS: Tab[] = [
  { route: { screen: 'trail' }, icon: 'trail', name: 'Тропа' },
  { route: { screen: 'book', place: { shelf: 'all' } }, icon: 'book', name: 'Книга' },
  { route: { screen: 'drills' }, icon: 'drills', name: 'Практика' },
  { route: { screen: 'play' }, icon: 'match', name: 'Партия' },
]
/** Полотно видит только разработчик: на своём компьютере, с ?debug в адресе или хозяин сайта. */
const DEV_TAB: Tab = { route: { screen: 'dev' }, icon: 'dev', name: 'Разработка', isDev: true }

/** На примерке «Книга» уже называется «Знания». */
const nameOnTrial = (tab: Tab): Tab =>
  tab.icon === 'book' && isOnTrial('knowledge') ? { ...tab, name: 'Знания' } : tab

/** Чего в меню нет. studio: прежний адрес мастерской, он остался в старых замечаниях. */
const OTHERS: Record<string, string> = {
  me: 'Аккаунт',
  'me/studio': 'Мастерская',
  studio: 'Мастерская',
  g: 'Партия',
}
/** Как раздел из адреса называется в меню. */
export function sectionName(address: string): string | undefined {
  const id = address.split('/')[0]!
  const name =
    OTHERS[address] ?? OTHERS[id] ?? [...TABS, DEV_TAB].find(({ route }) => route.screen === id)?.name
  return name && i18n.now.t(name)
}

/** Полотна висят поверх страницы без подложки. hidden: человек за столом, меню уехало за край. */
export function Menu({ hidden }: { hidden: boolean }) {
  const { t } = useI18n()
  const screen = usePlace((place) => place.route.screen)
  const tabs = useDebug() ? [...TABS, DEV_TAB] : TABS
  const isHere = (name: Route['screen']) => (name === screen ? 'page' : undefined)
  return (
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
        {tabs.map(nameOnTrial).map(({ route, icon, name, isDev }) => (
          <button
            key={icon}
            type="button"
            className={cx(isDev && styles['dev'])}
            aria-label={t(name)}
            aria-current={isHere(route.screen)}
            onClick={() => (route.screen === 'trail' && getPlace().trail ? returnToTrail() : go(route))}
          >
            <Icon name={icon} />
            <span>{t(name)}</span>
          </button>
        ))}
      </nav>
      <AccountPlate current={isHere('account')} />
    </header>
  )
}

function AccountPlate({ current }: { current: 'page' | undefined }) {
  const { t } = useI18n()
  const name = usePlayerName()
  const face = useSaved((state) => state.hero.face)
  const kyu = useSaved(kyuOf)
  const isGuest = useAccount(({ user, server }) => !user && server !== 'asking')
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
        <small>{isGuest ? t('вход не выполнен') : t('около {k} кю', { k: kyu })}</small>
      </span>
    </button>
  )
}
