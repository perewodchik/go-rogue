import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { startFeedback } from '../features/feedback/index.ts'
import { finishLogin, isLoginAnswer } from '../features/ogs/index.ts'
import { followAdmin, startAccount, startLang, watchGames } from '../model/index.ts'
import { followAddress, getPlace, go } from '../nav/index.ts'
import { keepOffline, note, pinSite, watchErrors } from '../platform/index.ts'
import { App } from './App.tsx'
import { followJourney } from './journey.ts'
import { listenKeys } from './shortcuts.ts'
import './app.css'

async function start(root: HTMLElement): Promise<void> {
  watchErrors(({ msg, at }) => note('error', { text: msg.slice(0, 200), at: at.slice(0, 200) }))
  pinSite()
  keepOffline()
  await startLang()
  listenKeys()
  followJourney()
  followAddress()
  if (isLoginAnswer()) void finishLogin().then(() => go({ screen: 'play', section: 'live' }))
  watchGames()
  followAdmin(
    () => go({ screen: 'account', tab: 'join' }),
    () => go({ screen: 'dev', tool: 'journey' }),
  )
  startAccount({
    isAtTable: () => !!getPlace().activity,
    redraw: () => {
      if (!getPlace().activity) go(getPlace().route, { replace: true })
    },
  })
  startFeedback()
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}
void start(document.getElementById('root')!)
