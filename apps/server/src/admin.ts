// Хозяйство сервера. Можно запускать, пока сервер работает.
import { randomInt } from 'node:crypto'
import { cpSync, existsSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { createInterface } from 'node:readline/promises'
import { Admins } from './accounts/admins.ts'
import { Accounts, type UserRow } from './accounts/accounts.ts'
import { Fault } from './fault.ts'
import { Feedback } from './feedback/feedback.ts'
import type { FeedbackNote } from './feedback/note.ts'
import { ERROR_TEXTS } from './http/error-texts.ts'
import { readSettings } from './settings.ts'
import { openStore, type Store } from './store/store.ts'

const HELP = `npm run admin -- users                          кто зарегистрирован
npm run admin -- password <логин>                задать новый пароль (Enter: придумать)
npm run admin -- owner <логин> [off]             дать или забрать права хозяина сайта
npm run admin -- feedback list                   открытые замечания
npm run admin -- feedback done <номер> "ответ"   отметить сделанным, автор увидит ответ
npm run admin -- feedback open <номер>           вернуть в открытые
npm run admin -- backup                          копия базы и замечаний в data/backup
Ключ --data <папка> выбирает другую папку данных.`

const args = process.argv.slice(2)
const { data } = readSettings(args)
const words = args.filter((arg, i) => arg !== '--data' && args[i - 1] !== '--data')

const day = (time: number | null) => (time ? new Date(time).toLocaleDateString('ru-RU') : '—')
function fail(message: string): void {
  console.error(message)
  process.exitCode = 1
}

function showNote({ no, at, page, shot, done, text }: FeedbackNote): string {
  const picture = shot ? `, снимок ${shot}` : ''
  return `${no}. ${day(at)} ${page}${picture}${done ? ', сделано' : ''}\n   ${text.replace(/\s+/g, ' ')}`
}

function runFeedback([action, no, ...reply]: string[]): void {
  const feedback = new Feedback(data)
  if (no && (action === 'done' || action === 'open')) {
    const note = feedback.mark(Number(no), action === 'done' ? reply.join(' ') : null)
    if (!note) fail('Такого номера нет.')
    else console.log(`Замечание ${note.no} ${action === 'done' ? 'отмечено' : 'снова открыто'}.`)
    return
  }
  const notes = feedback.all().filter((note) => !note.done || action === 'all')
  console.log(notes.map(showNote).join('\n') || 'Открытых замечаний нет.')
  console.log(`\nПапка: ${feedback.folder}`)
}

function listUsers(store: Store): void {
  const users = store.all<
    Pick<UserRow, 'login' | 'name' | 'created'> & { seen: number | null; games: number }
  >(
    `SELECT u.login, u.name, u.created,
        (SELECT max(seen) FROM sessions WHERE user = u.id) AS seen,
        (SELECT count(*) FROM history WHERE owner = 'u' || u.id) AS games
      FROM users u ORDER BY u.id`,
  )
  const line = ({ login, name, created, seen, games }: (typeof users)[number]) =>
    `${login} (${name}): с ${day(created)}, последний вход ${day(seen)}, партий ${games}`
  console.log(users.map(line).join('\n') || 'Пока никого.')
}

const EASY_TO_READ = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const inventPassword = () =>
  Array.from({ length: 14 }, () => EASY_TO_READ[randomInt(EASY_TO_READ.length)]).join('')

async function askPassword(): Promise<string> {
  if (!process.stdin.isTTY) return ''
  const terminal = createInterface({ input: process.stdin, output: process.stdout })
  const answer = await terminal.question('Новый пароль (Enter: придумать): ')
  terminal.close()
  return answer.trim()
}

async function changePassword(store: Store, login: string): Promise<void> {
  const accounts = new Accounts(store)
  const user = accounts.byLogin(login)
  if (!user) return fail('Такого логина нет.')
  const chosen = await askPassword()
  const password = chosen || inventPassword()
  try {
    await accounts.setPassword(user, password)
  } catch (error) {
    if (error instanceof Fault) return fail(ERROR_TEXTS[error.code])
    throw error
  }
  console.log(chosen ? 'Готово.' : `Новый пароль для ${user.login}: ${password}`)
  console.log('На всех устройствах нужно войти заново.')
}

function changeOwner(store: Store, login: string, off: boolean): void {
  const user = new Accounts(store).byLogin(login)
  if (!user) return fail('Такого логина нет.')
  const admins = new Admins(store)
  if (off) admins.revoke(user.id)
  else admins.grant(user.id)
  console.log(off ? `${user.login} больше не хозяин сайта.` : `${user.login} теперь хозяин сайта.`)
}

function backup(store: Store): void {
  const folder = join(data, 'backup', new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-'))
  mkdirSync(folder, { recursive: true })
  store.copyTo(join(folder, 'tropa.db'))
  const notes = join(data, 'feedback')
  if (existsSync(notes)) cpSync(notes, join(folder, 'feedback'), { recursive: true })
  console.log(`Копия: ${folder}`)
}

async function run([command, ...rest]: string[]): Promise<void> {
  if (!command || command === 'help') return console.log(HELP)
  if (!existsSync(data)) return fail(`Папки ${data} нет: сервер ещё не запускали.`)
  if (command === 'feedback') return runFeedback(rest)
  const store = openStore(data)
  if (command === 'users') listUsers(store)
  else if (command === 'password' && rest[0]) await changePassword(store, rest[0])
  else if (command === 'owner' && rest[0]) changeOwner(store, rest[0], rest[1] === 'off')
  else if (command === 'backup') backup(store)
  else {
    fail('Не понял команду.')
    console.log(HELP)
  }
  store.close()
}

await run(words)
