// Готовит сборку для Vercel: приложение раздаёт сама площадка, запросы к /api выполняет одна функция.
// npm run build:cloud. Получается .vercel/output, дальше его выкладывает Vercel.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { PAGES } from '@tropa/protocol'
import { build } from 'vite'
import { SECURITY_HEADERS } from '../src/http/headers.ts'
import { markPage } from '../src/http/static.ts'

const ROOT = resolve(import.meta.dirname, '../../..')
const SITE = join(ROOT, 'apps/web/dist/site')
const OUT = join(ROOT, '.vercel/output')
const FUNCTION = join(OUT, 'functions/api.func')

/** Рядом с базой Neon: каждый запрос сверяется с ней. */
const REGION = 'fra1'
/** Наибольшее на бесплатном тарифе: столько живёт поток партии, потом браузер открывает новый. */
const MAX_SECONDS = 300

/**
 * Посещения считает Vercel, без cookie. Номер партии это ключ к ней, поэтому в отчёт он не попадает.
 * Отдельный файл, а не код в странице: встроенные скрипты запрещены заголовком.
 */
const ANALYTICS = `window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments) }
window.va('beforeSend', function (event) {
  return Object.assign({}, event, { url: event.url.replace(/([/#]g\\/)[^/?#]+/, '$1id') })
})
`
const ANALYTICS_TAGS =
  '<script defer src="/analytics.js"></script>\n<script defer src="/_vercel/insights/script.js"></script>\n</head>'

const write = (path: string, content: string | object) =>
  writeFileSync(path, typeof content === 'string' ? content : JSON.stringify(content, null, 2))

function copySite(): void {
  const to = join(OUT, 'static')
  cpSync(SITE, to, { recursive: true })
  const page = readFileSync(join(SITE, 'index.html'), 'utf8')
  write(join(to, 'index.html'), markPage(page, '/').replace('</head>', ANALYTICS_TAGS))
  write(join(to, 'analytics.js'), ANALYTICS)
}

async function buildFunction(): Promise<void> {
  await build({
    configFile: false,
    logLevel: 'warn',
    root: join(ROOT, 'apps/server'),
    ssr: { noExternal: true },
    build: {
      ssr: 'src/cloud/entry.ts',
      outDir: FUNCTION,
      emptyOutDir: true,
      target: 'node24',
      rolldownOptions: { output: { entryFileNames: 'index.mjs', codeSplitting: false } },
    },
  })
  write(join(FUNCTION, '.vc-config.json'), {
    runtime: 'nodejs24.x',
    handler: 'index.mjs',
    launcherType: 'Nodejs',
    shouldAddHelpers: false,
    supportsResponseStreaming: true,
    supportsCancellation: true,
    maxDuration: MAX_SECONDS,
    regions: [REGION],
  })
}

rmSync(OUT, { recursive: true, force: true })
mkdirSync(FUNCTION, { recursive: true })
copySite()
await buildFunction()
write(join(OUT, 'config.json'), {
  version: 3,
  routes: [
    { src: '^/.*$', headers: SECURITY_HEADERS, continue: true },
    // В имени этих файлов отпечаток содержимого: они не меняются.
    {
      src: '^/assets/.*$',
      headers: { 'Cache-Control': 'public, max-age=31536000, immutable' },
      continue: true,
    },
    { src: '^/api(?:/.*)?$', dest: '/api' },
    { handle: 'filesystem' },
    { src: `^/(?:${PAGES.join('|')})(?:/(?:[\\w%-]*|\\d+\\.\\d+))*$`, dest: '/index.html' },
  ],
})
console.log(`Готово: ${OUT}`)
