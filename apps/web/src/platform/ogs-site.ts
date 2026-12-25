declare global {
  interface Window {
    TropaKeys?: { ogsHost?: string }
  }
}

/** Адрес сайта OGS. Проверки и свои копии называют другой. */
export const OGS = (
  (typeof window === 'undefined' ? undefined : window.TropaKeys?.ogsHost) || 'https://online-go.com'
).replace(/\/$/, '')
