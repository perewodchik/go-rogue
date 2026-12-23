import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { startLang, watchGames } from '../model/index.ts'
import { followAddress } from '../nav/index.ts'
import { App } from './App.tsx'
import { listenKeys } from './shortcuts.ts'
import './app.css'

async function start(root: HTMLElement): Promise<void> {
  await startLang()
  listenKeys()
  followAddress()
  watchGames()
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}
void start(document.getElementById('root')!)
