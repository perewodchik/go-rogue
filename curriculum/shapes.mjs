// Собирает docs/learning/02-shapes-table.md из точного перебора: node curriculum/shapes.mjs
import { writeFileSync } from 'node:fs'
import { shapes, status } from '../tools/life-status.mjs'

const mark = (rows, pts, c) => rows.map((r, y) => [...r].map((ch, x) => (pts.some(([a, b]) => a === x && b === y) ? c : ch)).join(' '))
const verdict = { жива: 'Жива', мертва: 'Мертва', 'решает ход': 'Решает очередь хода', ко: 'Ко, если первыми ходят белые' }
let md = `<!-- Файл собран: node curriculum/shapes.mjs -->
# Фигуры, посчитанные перебором

Чёрные \`X\` окружены живыми белыми \`O\`. За краем схемы в углу и у стороны находится край доски. \`*\` — пункт, где белые убивают первым ходом.

Внешних дыханий у чёрных нет, если не сказано иное. Свободный пункт снаружи может изменить ответ, это видно на трёх шестёрках в углу.
`
for (const [title, rows, expected] of shapes) {
  const s = status(rows)
  if (s.name !== expected) throw new Error(title)
  const pts = s.name === 'решает ход' ? s.kills : []
  md += `\n## ${title}\n\n**${verdict[s.name]}.**\n\n\`\`\`text\n${mark(rows, pts, '*').join('\n')}\n\`\`\`\n`
}
writeFileSync(new URL('../docs/learning/02-shapes-table.md', import.meta.url), md)
console.log('фигур', shapes.length)
