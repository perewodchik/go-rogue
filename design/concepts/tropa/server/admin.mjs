// Хозяйство сервера. Можно запускать, пока сервер работает.
import { randomInt } from 'node:crypto'
import { cpSync, existsSync, mkdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { createInterface } from 'node:readline/promises'
import { fileURLToPath } from 'node:url'
import { accounts } from './lib/accounts.mjs'
import { feedback } from './lib/feedback.mjs'
import { TEXT } from './lib/http.mjs'
import { openStore } from './lib/store.mjs'

const all = process.argv.slice(2), d = all.indexOf('--data'), DATA = resolve(d < 0 ? join(dirname(fileURLToPath(import.meta.url)), 'data') : all[d + 1]), [cmd, a, b, ...rest] = d < 0 ? all : all.filter((_, i) => i !== d && i !== d + 1)
const HELP = `node server/admin.mjs users                          кто зарегистрирован
node server/admin.mjs password <логин>                задать новый пароль (Enter: придумать)
node server/admin.mjs feedback list                   открытые замечания
node server/admin.mjs feedback done <номер> "ответ"   отметить сделанным, автор увидит ответ
node server/admin.mjs feedback open <номер>           вернуть в открытые
node server/admin.mjs backup                          копия базы и замечаний в data/backup
Ключ --data <папка> выбирает другую папку данных.`
const day = t => (t ? new Date(t).toLocaleDateString('ru-RU') : '—'), fail = m => { console.error(m); process.exitCode = 1 }
if (!cmd || cmd === 'help') { console.log(HELP); process.exit() }
if (!existsSync(DATA)) { fail(`Папки ${DATA} нет: сервер ещё не запускали.`); process.exit() }

if (cmd === 'feedback') {
  const F = feedback(DATA)
  if (a === 'done' && b) { const reply = rest.join(' '), x = F.done(b, reply); x ? console.log(`Замечание ${x.no} отмечено.`) : fail('Такого номера нет.') }
  else if (a === 'open' && b) { const x = F.reopen(b); x ? console.log(`Замечание ${x.no} снова открыто.`) : fail('Такого номера нет.') }
  else { const l = F.all().filter(x => !x.done || a === 'all'); console.log(l.length ? l.map(x => `${x.no}. ${day(x.at)} ${x.page || ''}${x.shot ? `, снимок ${x.shot}` : ''}${x.done ? ', сделано' : ''}\n   ${x.text.replace(/\s+/g, ' ')}`).join('\n') : 'Открытых замечаний нет.'); console.log(`\nПапка: ${F.dir}`) }
} else {
  const store = openStore(DATA), A = accounts(store)
  if (cmd === 'users') { const l = store.all("SELECT u.id, u.login, u.name, u.created, (SELECT max(seen) FROM sessions WHERE user = u.id) AS seen, (SELECT count(*) FROM history WHERE owner = 'u' || u.id) AS games FROM users u ORDER BY u.id"); console.log(l.length ? l.map(u => `${u.login} (${u.name}): с ${day(u.created)}, последний вход ${day(u.seen)}, партий ${u.games}`).join('\n') : 'Пока никого.') }
  else if (cmd === 'password' && a) {
    const u = A.byLogin(a); if (!u) fail('Такого логина нет.'); else {
      let p = ''; if (process.stdin.isTTY) { const r = createInterface({ input: process.stdin, output: process.stdout }); p = (await r.question('Новый пароль (Enter: придумать): ')).trim(); r.close() }
      const made = !p; if (made) p = Array.from({ length: 14 }, () => 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'[randomInt(55)]).join('')
      try { await A.setPassword(u, p); console.log(made ? `Новый пароль для ${u.login}: ${p}` : 'Готово.'); console.log('На всех устройствах нужно войти заново.') } catch (e) { fail(TEXT[e.code] || e.message) }
    }
  } else if (cmd === 'backup') { const dir = join(DATA, 'backup', new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')); mkdirSync(dir, { recursive: true }); store.run('VACUUM INTO ?', join(dir, 'tropa.db')); if (existsSync(join(DATA, 'feedback'))) cpSync(join(DATA, 'feedback'), join(dir, 'feedback'), { recursive: true }); console.log(`Копия: ${dir}`) }
  else { fail('Не понял команду.'); console.log(HELP) }
  store.close()
}
