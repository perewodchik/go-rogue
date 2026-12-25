import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { startFeedback } from '../features/feedback/index.ts'
import { startAccount, startLang, watchGames } from '../model/index.ts'
import { followAddress, getPlace, go } from '../nav/index.ts'
import { keepOffline, pinSite, watchErrors } from '../platform/index.ts'
import { App } from './App.tsx'
import { listenKeys } from './shortcuts.ts'
import './app.css'

async function start(root: HTMLElement): Promise<void> {
  watchErrors()
  pinSite()
  keepOffline()
  await startLang()
  listenKeys()
  followAddress()
  watchGames()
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
