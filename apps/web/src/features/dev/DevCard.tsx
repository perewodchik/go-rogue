// Вход в «Разработку» со страницы аккаунта: на телефоне пятого полотна в меню нет.
import { Button, Card } from '@tropa/ui'
import { go } from '../../nav/index.ts'
import { useDebug } from '../../platform/index.ts'
import type { DevTool } from './DevScreen.tsx'
import styles from './DevScreen.module.css'

export function DevCard({ tools }: { tools: readonly DevTool[] }) {
  if (!useDebug()) return null
  return (
    <Card className={styles['card']}>
      <h2>Разработка</h2>
      <div>
        {tools.map(({ id, name }) => (
          <Button key={id} onClick={() => go({ screen: 'dev', tool: id })}>
            {name}
          </Button>
        ))}
      </div>
    </Card>
  )
}
