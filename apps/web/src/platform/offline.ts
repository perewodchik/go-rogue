import { siteUrl } from './site.ts'

/** Просит браузер сохранить приложение, чтобы оно открывалось без сети. Мешать запуску это не должно. */
export function keepOffline(): void {
  if (import.meta.env.DEV || __AS_FILE__ || !('serviceWorker' in navigator)) return
  addEventListener('load', () => {
    navigator.serviceWorker.register(`${siteUrl()}sw.js`).catch(() => {})
  })
}
