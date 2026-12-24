// Всё, что не ушло, одним файлом: человеку это страница со снимками, программе JSON внутри неё.
import { i18n } from '@tropa/i18n'
import { downloadFile } from '../../../platform/index.ts'
import { waitingNotes } from './box.ts'
import type { Note } from './types.ts'

const SIGNS: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }
const escape = (text: string) => text.replace(/[&<>"]/g, (sign) => SIGNS[sign]!)
const LOOK =
  'body{font:17px/1.5 system-ui,sans-serif;max-width:1100px;margin:32px auto;padding:0 20px;color:#1f2a4d}article{margin:0 0 48px;padding-top:24px;border-top:3px solid #d3e2c6}h2{margin:0}p{white-space:pre-wrap;font-size:19px}img{max-width:100%;border:2px solid #d3e2c6;border-radius:12px}pre{white-space:pre-wrap;overflow-wrap:anywhere;font-size:14px;background:#eef6e6;padding:16px;border-radius:12px}'

const article = ({ no, at, page, text, shot, ctx }: Note) =>
  `<article id="note-${no}"><h2>№${no}</h2>` +
  `<small>${new Date(at).toLocaleString('ru-RU')}, ${escape(page)}</small><p>${escape(text)}</p>` +
  (shot ? `<img id="shot-${no}" src="${shot}" alt="">` : '') +
  `<details><summary>${escape(i18n.now.t('Подробности'))}</summary>` +
  `<pre>${escape(JSON.stringify(ctx, null, 1))}</pre></details></article>`

export async function saveNotes(): Promise<void> {
  const notes = await waitingNotes()
  const day = new Date().toISOString().slice(0, 10)
  const title = escape(i18n.now.t('Замечания к «Тропе го»'))
  const data = notes.map((note) => ({
    ...note,
    at: new Date(note.at).toISOString(),
    shot: note.shot && `#shot-${note.no}`,
  }))
  const page = [
    `<!DOCTYPE html><html lang="${i18n.now.lang === 'zh' ? 'zh-CN' : 'ru'}"><meta charset="utf-8">`,
    `<title>${title} ${day}</title><style>${LOOK}</style><h1>${title}</h1>`,
    ...notes.map(article),
    `<script type="application/json" id="tropa-feedback">${JSON.stringify(data).replace(/</g, '\\u003c')}</script></html>`,
  ]
  downloadFile(`tropa-zamechaniya-${day}.html`, page.join('\n'), 'text/html')
}
