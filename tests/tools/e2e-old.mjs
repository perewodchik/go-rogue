// npm run e2e:old: те же сценарии на прототипе. Так проверяют сам сценарий: образец это прототип.
import { spawnSync } from 'node:child_process'

const args = ['node_modules/@playwright/test/cli.js', 'test', ...process.argv.slice(2)]
const env = { ...process.env, TROPA_APP: 'old' }
process.exitCode = spawnSync(process.execPath, args, { stdio: 'inherit', env }).status ?? 1
