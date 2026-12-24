// Вкладка «Разработка»: инструменты для своих. Сами инструменты даёт app, здесь только их список.
import { Page, Tabs } from '@tropa/ui'
import { type ReactNode, Suspense } from 'react'
import { turnTo } from '../../nav/index.ts'
import styles from './DevScreen.module.css'

export interface DevTool {
  /** Он же в адресе: #dev/<id>. */
  id: string
  name: string
  /** page: то, что стоит в адресе дальше. */
  show(page?: string): ReactNode
}
export interface DevScreenProps {
  tools: readonly DevTool[]
  tool?: string
  page?: string
}

export function DevScreen({ tools, tool, page }: DevScreenProps) {
  const chosen = tools.find(({ id }) => id === tool) ?? tools[0]!
  return (
    <Page className={styles['dev']}>
      <header className={styles['head']}>
        <Tabs
          label="Инструменты"
          tabs={tools.map(({ id, name }) => ({ id, label: name }))}
          active={chosen.id}
          onChange={(id) => id !== chosen.id && turnTo({ screen: 'dev', tool: id })}
        />
        <p>
          <kbd>F1</kbd> отладка поверх любой страницы
        </p>
      </header>
      {/* key: прежний инструмент уходит сразу, а не когда загрузится новый. */}
      <Suspense key={chosen.id}>{chosen.show(page)}</Suspense>
    </Page>
  )
}
