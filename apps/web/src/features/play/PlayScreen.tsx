// Партия: соперники с тропы, друг по ссылке, OGS, Fox. Стол у них один и тот же.
import type { PersonId } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { Page } from '@tropa/ui'
import { type ReactNode, useEffect, useState } from 'react'
import { getSaved, hasMet } from '../../model/index.ts'
import { type Route, turnTo } from '../../nav/index.ts'
import { chooseRival, seatLatest } from './choice.ts'
import { Crowd } from './Crowd.tsx'
import styles from './PlayScreen.module.css'
import { Versus } from './Versus.tsx'
import { WaitingGames } from './WaitingGames.tsx'

type Section = Extract<Route, { screen: 'play' }>['section']
export interface PlayScreenProps {
  section: Section
  rival?: PersonId
  /** Содержимое разделов дают другие экраны. */
  friend: ReactNode
  live: ReactNode
  fox: ReactNode
}

export function PlayScreen({ section, rival, ...panes }: PlayScreenProps) {
  useState(() => {
    if (rival && hasMet(getSaved(), rival)) chooseRival(rival)
    else seatLatest()
  })
  useEffect(() => {
    if (rival && hasMet(getSaved(), rival)) chooseRival(rival)
  }, [rival])
  const modes = <Modes section={section} />
  if (section)
    return (
      <Page className={styles['play']}>
        {modes}
        {panes[section]}
      </Page>
    )
  return (
    <Page className={styles['play']}>
      <div className={styles['hall']}>
        <div className={styles['rivals']}>
          <div className={styles['bar']}>
            {modes}
            <WaitingGames />
          </div>
          <Crowd />
        </div>
        <Versus />
      </div>
    </Page>
  )
}

function Modes({ section }: { section: Section }) {
  const { t } = useI18n()
  const all: [Section, string][] = [
    [undefined, t('Соперники')],
    ['friend', t('С другом')],
    ['live', t('OGS')],
    ['fox', t('Fox')],
  ]
  return (
    <div className={styles['modes']} role="tablist" aria-label={t('С кем играть')}>
      {all.map(([mode, name]) => (
        <button
          key={name}
          type="button"
          role="tab"
          aria-selected={mode === section}
          onClick={() => mode !== section && turnTo({ screen: 'play', section: mode })}
        >
          {name}
        </button>
      ))}
    </div>
  )
}
