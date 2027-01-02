// Меню: перекладина на двух верёвках, поверх неё переброшены полотна. Двигается только длина открытого.
import { i18n, useI18n } from '@tropa/i18n'
import { cx, findTheme, Icon, type IconName, Portrait } from '@tropa/ui'
import type { CSSProperties } from 'react'
import {
  currentDistrict,
  faceOf,
  kyuOf,
  pageTheme,
  useAccount,
  useIsNight,
  usePlayerName,
  useSaved,
} from '../model/index.ts'
import { getPlace, go, returnToTrail, type Route, usePlace } from '../nav/index.ts'
import { useDebug } from '../platform/index.ts'
import { useIsPhone } from '../table/index.ts'
import { Logo } from './Logo.tsx'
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
  { route: { screen: 'book', place: { shelf: 'all' } }, icon: 'book', name: 'Знания' },
  { route: { screen: 'drills' }, icon: 'drills', name: 'Практика' },
  { route: { screen: 'play' }, icon: 'match', name: 'Партия' },
]
/** Полотно видит только разработчик: на своём компьютере, с ?debug в адресе или хозяин сайта. */
const DEV_TAB: Tab = { route: { screen: 'dev' }, icon: 'dev', name: 'Разработка', isDev: true }

/** Чего в меню нет. studio: прежний адрес мастерской, он остался в старых замечаниях. */
const OTHERS: Record<string, string> = {
  me: 'Аккаунт',
  'me/studio': 'Мастерская',
  studio: 'Мастерская',
  g: 'Партия',
}
/** Курсы стоят в «Знаниях», хотя адрес у них прежний: drills/course. */
const COURSES = 'drills/course'
/** Как раздел из адреса называется в меню. */
export function sectionName(address: string): string | undefined {
  const id = address.startsWith(COURSES) ? 'book' : address.split('/')[0]!
  const name =
    OTHERS[address] ?? OTHERS[id] ?? [...TABS, DEV_TAB].find(({ route }) => route.screen === id)?.name
  return name && i18n.now.t(name)
}

/** Полотна висят поверх страницы без подложки. hidden: человек за столом, меню уехало за край. */
export function Menu({ hidden }: { hidden: boolean }) {
  const { t } = useI18n()
  const screen = usePlace(({ route }) => (route.screen === 'drills' && route.course ? 'book' : route.screen))
  const tabs = useDebug() ? [...TABS, DEV_TAB] : TABS
  const isHere = (name: Route['screen']) => (name === screen ? 'page' : undefined)
  const night = useNightBar(screen === 'trail')
  return (
    <header
      className={cx(styles['menu'], hidden && styles['away'])}
      style={night}
      data-tone={night && 'dark'}
      inert={hidden}
    >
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
        {tabs.map(({ route, icon, name, isDev }) => (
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

/**
 * Тропа ночью остаётся дневной, а полоса меню на телефоне темнеет, как во всех разделах:
 * иначе она вспыхивала бы при каждом переходе.
 */
function useNightBar(isTrail: boolean): CSSProperties | undefined {
  const isPhone = useIsPhone()
  const isNight = useIsNight()
  const id = useSaved((state) => pageTheme(state.set.theme, currentDistrict(state).id))
  if (!isTrail || !isPhone || !isNight) return undefined
  const { colors } = findTheme(id, true)
  return Object.fromEntries(Object.entries(colors).map(([name, color]) => [`--${name}`, color]))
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
