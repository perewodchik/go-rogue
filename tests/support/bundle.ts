import { build, type Rolldown } from 'vite'

/** Собирает модуль в один скрипт, чтобы положить его на пустую страницу: содержимое встаёт в window[name]. */
export async function bundle(entry: string, name: string): Promise<string> {
  const result = await build({
    configFile: false,
    logLevel: 'error',
    build: { write: false, minify: false, lib: { entry, name, formats: ['iife'], fileName: 'bundle' } },
  })
  const [first] = result as Rolldown.RolldownOutput[]
  return first!.output[0].code
}
