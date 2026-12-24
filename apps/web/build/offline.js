// Работа без сети. Сборка дописывает сверху VERSION и FILES, см. offline.ts.
/* global VERSION, FILES */
const CACHE = `tropa-${VERSION}`
/** Столько ждём сеть, прежде чем открыть сохранённую страницу. */
const PATIENCE = 4000

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)))
})

// Новая версия вступает в дело, когда закрыты все страницы со старой: до этого её файлы ещё нужны.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => names.filter((name) => name.startsWith('tropa-') && name !== CACHE))
      .then((old) => Promise.all(old.map((name) => caches.delete(name)))),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  const home = new URL(self.registration.scope)
  if (request.method !== 'GET' || url.origin !== home.origin) return
  const path = url.pathname.slice(home.pathname.length)
  if (path.startsWith('api/')) return
  if (request.mode === 'navigate' && (!path || path === 'index.html')) event.respondWith(openPage(request))
  else if (FILES.includes(path)) event.respondWith(readFile(request, path))
})

const saved = async (path) => (await caches.open(CACHE)).match(path)

/** Страница всегда свежая, если сеть отвечает. */
async function openPage(request) {
  const late = new Promise((_, fail) => setTimeout(fail, PATIENCE, new Error('Сеть молчит')))
  const page = fetch(request)
  try {
    return await Promise.race([page, late])
  } catch {
    return (await saved('index.html')) ?? page
  }
}

const readFile = async (request, path) => (await saved(path)) ?? fetch(request)
