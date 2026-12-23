// Запускает команды npm одновременно и показывает вывод только тех, что не прошли.
import { spawn } from 'node:child_process'

const run = (name) =>
  new Promise((done) => {
    const started = Date.now()
    const child = spawn('npm', ['run', '--silent', name], { shell: process.platform === 'win32' })
    let out = ''
    child.stdout.on('data', (d) => (out += d))
    child.stderr.on('data', (d) => (out += d))
    child.on('close', (code) => {
      console.log(`${code ? '✗' : '✓'} ${name}  ${((Date.now() - started) / 1000).toFixed(1)} с`)
      if (code) console.log(out)
      done(code)
    })
  })

const codes = await Promise.all(process.argv.slice(2).map(run))
process.exit(codes.some(Boolean) ? 1 : 0)
