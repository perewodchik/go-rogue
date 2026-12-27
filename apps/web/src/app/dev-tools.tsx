// Инструменты вкладки «Разработка». Чтобы добавить новый, сделайте ему папку в features и строку здесь:
// вкладка и адрес #dev/<id> появятся сами. Загружаются, когда их открыли.
import { lazy } from 'react'
import { NotesDraft } from '../features/book/index.ts'
import type { DevTool } from '../features/dev/index.ts'
import { FoxPane } from '../features/fox/index.ts'
import { FriendPane } from '../features/friend/index.ts'
import { MatchDraft } from '../features/match/index.ts'
import { OgsDraft } from '../features/ogs/index.ts'
import { LobbyDraft } from '../features/play/index.ts'
import { GamesDraft } from '../features/records/index.ts'

const DesignScreen = lazy(() => import('../features/design/index.ts'))
const JourneyScreen = lazy(() => import('../features/journey/index.ts'))
const RemarksScreen = lazy(() => import('../features/remarks/index.ts'))
const BotsScreen = lazy(() => import('../features/bots/index.ts'))

export const DEV_TOOLS: readonly DevTool[] = [
  { id: 'design', name: 'Дизайн', show: (page) => <DesignScreen page={page} /> },
  { id: 'notes', name: 'Записки', show: (page) => <NotesDraft {...(page && { page })} /> },
  {
    id: 'play',
    name: 'Главная партий',
    show: (page) => (
      <LobbyDraft
        page={page}
        noServer={<FriendPane />}
        ogs={
          <OgsDraft
            past={(user, account) => (
              <GamesDraft from="ogs" own={user?.name ?? ''} id={user?.id} account={account} />
            )}
          />
        }
        fox={<FoxPane isWide past={(name, uid) => <GamesDraft from="fox" own={name} id={uid} />} />}
      />
    ),
  },
  { id: 'match', name: 'Партия', show: (page) => <MatchDraft {...(page && { page })} /> },
  { id: 'journey', name: 'Люди', show: (page) => <JourneyScreen {...(page && { page })} /> },
  { id: 'remarks', name: 'Замечания', show: () => <RemarksScreen /> },
  { id: 'bots', name: 'Боты', show: () => <BotsScreen /> },
]
