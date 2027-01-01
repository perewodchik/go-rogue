// Инструменты вкладки «Разработка». Чтобы добавить новый, сделайте ему папку в features и строку здесь:
// вкладка и адрес #dev/<id> появятся сами. Загружаются, когда их открыли.
import { lazy } from 'react'
import { KnowledgeDraft, NotesDraft } from '../features/book/index.ts'
import { courseCards } from '../features/course/index.ts'
import type { DevTool } from '../features/dev/index.ts'
import { PracticeDraft } from '../features/drills/index.ts'
import { lifeDecks } from '../features/life/index.ts'
import { MatchDraft } from '../features/match/index.ts'

const DesignScreen = lazy(() => import('../features/design/index.ts'))
const JourneyScreen = lazy(() => import('../features/journey/index.ts'))
const RemarksScreen = lazy(() => import('../features/remarks/index.ts'))
const BotsScreen = lazy(() => import('../features/bots/index.ts'))

export const DEV_TOOLS: readonly DevTool[] = [
  { id: 'design', name: 'Дизайн', show: (page) => <DesignScreen page={page} /> },
  {
    id: 'knowledge',
    name: 'Знания',
    show: () => <KnowledgeDraft courses={courseCards} />,
  },
  { id: 'practice', name: 'Практика', show: () => <PracticeDraft decks={lifeDecks} /> },
  { id: 'notes', name: 'Записки', show: (page) => <NotesDraft {...(page && { page })} /> },
  { id: 'match', name: 'Партия', show: (page) => <MatchDraft {...(page && { page })} /> },
  { id: 'journey', name: 'Люди', show: (page) => <JourneyScreen {...(page && { page })} /> },
  { id: 'remarks', name: 'Замечания', show: () => <RemarksScreen /> },
  { id: 'bots', name: 'Боты', show: () => <BotsScreen /> },
]
