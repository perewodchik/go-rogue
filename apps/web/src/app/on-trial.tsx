// Примерка: черновик раздела встаёт на место настоящего, с меню и адресом, как увидит его игрок.
// Работает только у разработчика и только в этом браузере.
import { Button } from '@tropa/ui'
import { type ReactNode, useState } from 'react'
import { go, type Route } from '../nav/index.ts'
import { isDebug, readJson, writeJson } from '../platform/index.ts'
import styles from './on-trial.module.css'

const KEY = 'tropa.trial'
export type Trial = 'knowledge' | 'practice'
const PLACES: Record<Trial, { route: Route; name: string }> = {
  knowledge: { route: { screen: 'book', place: { shelf: 'all' } }, name: 'Книга' },
  practice: { route: { screen: 'drills' }, name: 'Практика' },
}
const chosen = () => readJson<Trial[]>(KEY) ?? []
export const isOnTrial = (id: Trial): boolean => isDebug() && chosen().includes(id)

/** Над черновиком в «Разработке»: поставить на место раздела или убрать. */
export function TrialBar({ id, children }: { id: Trial; children: ReactNode }) {
  const [isOn, setIsOn] = useState(() => isOnTrial(id))
  const { route, name } = PLACES[id]
  const put = (isOn: boolean) => {
    const others = chosen().filter((other) => other !== id)
    writeJson(KEY, isOn ? [...others, id] : others)
    setIsOn(isOn)
  }
  return (
    <>
      <div className={styles['bar']}>
        <Button
          variant="primary"
          onClick={() => {
            put(true)
            go(route)
          }}
        >
          Открыть на весь экран
        </Button>
        {isOn && <Button onClick={() => put(false)}>Вернуть прежний раздел</Button>}
        <p>
          {isOn
            ? `Сейчас стоит вместо раздела «${name}». Видите это только вы, в этом браузере.`
            : `Встанет вместо раздела «${name}», с обычным меню. Увидите это только вы, в этом браузере.`}
        </p>
      </div>
      {children}
    </>
  )
}
