import { PATHS_MARK, SERVER_MARK } from '@tropa/protocol'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { freshArt } from './build/fresh-art.ts'
import { offline } from './build/offline.ts'

const SERVER = process.env.TROPA_SERVER ?? 'http://127.0.0.1:8147'

/** В разработке страницу отдаёт Vite, поэтому метку сервера ставит он. В готовой сборке её ставит сервер. */
const serverMark = (): Plugin => ({
  name: 'tropa-server-mark',
  apply: 'serve',
  transformIndexHtml: () => [
    { tag: 'meta', attrs: { name: SERVER_MARK, content: PATHS_MARK }, injectTo: 'head' },
  ],
})

/**
 * В разработке Vite отдаёт JSON уже скриптом, а браузер при `with { type: 'json' }` ждёт сам JSON
 * и отказывает. Пометка нужна только Node, поэтому в разработке её снимаем.
 */
const plainJson = (): Plugin => ({
  name: 'tropa-plain-json',
  apply: 'serve',
  enforce: 'pre',
  transform: (code, id) =>
    id.endsWith('.ts') && code.includes("type: 'json'")
      ? code.replace(/, \{ with: \{ type: 'json' \} \}|(?<=') with \{ type: 'json' \}/g, '')
      : null,
})

/** Страница, открытая как файл, не умеет загружать модули: собираем один обычный скрипт. */
const classicScript = (): Plugin => ({
  name: 'tropa-classic-script',
  enforce: 'post',
  transformIndexHtml: {
    order: 'post',
    handler: (html) =>
      html
        .replace(/<script type="module" crossorigin/g, '<script defer')
        .replace(/ crossorigin(?= href="\.)/g, ''),
  },
})

/**
 * В обычном скрипте нет `import.meta`, и `new URL('data:…', import.meta.url)` падает на пустом основании.
 * Файлы к этому времени уже вшиты в страницу, поэтому за основание берём её адрес.
 */
const pageAddress = (): Plugin => ({
  name: 'tropa-page-address',
  enforce: 'post',
  transform: (code) =>
    code.includes('import.meta.url') ? code.replaceAll('import.meta.url', 'document.baseURI') : null,
})

export default defineConfig(({ mode }) => {
  const asFile = mode === 'file'
  return {
    root: import.meta.dirname,
    base: './',
    define: { __AS_FILE__: JSON.stringify(asFile) },
    plugins: [
      react(),
      serverMark(),
      plainJson(),
      freshArt(),
      ...(asFile ? [classicScript(), pageAddress()] : [offline()]),
    ],
    server: { port: 5180, strictPort: true, proxy: { '/api': { target: SERVER, changeOrigin: false } } },
    worker: { format: 'es' as const },
    build: {
      outDir: asFile ? 'dist/file' : 'dist/site',
      emptyOutDir: true,
      assetsInlineLimit: asFile ? (file) => (file.endsWith('.bin') ? true : undefined) : undefined,
      modulePreload: asFile ? false : undefined,
      cssCodeSplit: !asFile,
      chunkSizeWarningLimit: asFile ? 4000 : 700,
      rolldownOptions: asFile ? { output: { format: 'iife' as const, codeSplitting: false } } : {},
    },
  }
})
