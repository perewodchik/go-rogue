import { build, type Rolldown } from 'vite'

export interface Bundle {
  script: string
  styles: string
}

/** Собирает модуль в один скрипт, чтобы положить его на пустую страницу: содержимое встаёт в window[name]. */
export async function bundle(entry: string, name: string): Promise<Bundle> {
  const result = await build({
    configFile: false,
    logLevel: 'error',
    define: { 'process.env.NODE_ENV': '"production"' },
    build: { write: false, minify: false, lib: { entry, name, formats: ['iife'], fileName: 'bundle' } },
  })
  const [first] = result as Rolldown.RolldownOutput[]
  const [script, ...rest] = first!.output
  const sheet = rest.find((file) => file.type === 'asset' && file.fileName.endsWith('.css'))
  return { script: script.code, styles: sheet?.type === 'asset' ? String(sheet.source) : '' }
}
