// Где лежит KataGo. Своя папка создаётся командой npm run katago, в git она не попадает.
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'

export const KATAGO_HOME = resolve(import.meta.dirname, '../../katago')

export interface KatagoFiles {
  program: string
  model: string
}

/** null: KataGo не установлен. TROPA_KATAGO=off выключает его, иначе это путь к своей программе. */
export function findKatago(env: NodeJS.ProcessEnv = process.env): KatagoFiles | null {
  const own = env['TROPA_KATAGO']
  if (own === 'off') return null
  const program = own ?? resolve(KATAGO_HOME, 'bin/katago')
  const model = env['TROPA_KATAGO_MODEL'] ?? resolve(KATAGO_HOME, 'model.bin.gz')
  return existsSync(program) && existsSync(model) ? { program, model } : null
}
