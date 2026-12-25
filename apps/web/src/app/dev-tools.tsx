// Инструменты вкладки «Разработка». Чтобы добавить новый, сделайте ему папку в features и строку здесь:
// вкладка и адрес #dev/<id> появятся сами. Загружаются, когда их открыли.
import { lazy } from 'react'
import { NotesDraft } from '../features/book/index.ts'
import type { DevTool } from '../features/dev/index.ts'

const DesignScreen = lazy(() => import('../features/design/index.ts'))
const JourneyScreen = lazy(() => import('../features/journey/index.ts'))
const BotsScreen = lazy(() => import('../features/bots/index.ts'))

export const DEV_TOOLS: readonly DevTool[] = [
  { id: 'design', name: 'Дизайн-система', show: (page) => <DesignScreen page={page} /> },
  { id: 'notes', name: 'Новые записки', show: (page) => <NotesDraft {...(page && { page })} /> },
  { id: 'journey', name: 'Пути людей', show: (page) => <JourneyScreen {...(page && { page })} /> },
  { id: 'bots', name: 'Турнир ботов', show: () => <BotsScreen /> },
]
