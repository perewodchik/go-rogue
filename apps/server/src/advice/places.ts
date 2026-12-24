// Где лежит KataGo. Своя папка создаётся командой npm run katago, в git она не попадает.
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'

export const KATAGO_HOME = resolve(import.meta.dirname, '../../katago')

export interface KatagoFiles {
  program: string
  model: string
}

/** null: KataGo не установлен. TROPA_KATAGO=off выключает его, иначе это путь к своей программе. */
export function findKatago(env: NodeJS.ProcessEnv = process.env, home = KATAGO_HOME): KatagoFiles | null {
  const own = env['TROPA_KATAGO']
  if (own === 'off') return null
  // На Windows у программы есть расширение.
  const programs = own ? [own] : ['bin/katago', 'bin/katago.exe'].map((file) => resolve(home, file))
  const program = programs.find((file) => existsSync(file))
  const model = env['TROPA_KATAGO_MODEL'] ?? resolve(home, 'model.bin.gz')
  return program && existsSync(model) ? { program, model } : null
}
