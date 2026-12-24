#!/usr/bin/env node
// Вместо KataGo: отвечает на каждый вопрос первым свободным пунктом сверху слева. Коми 13 его роняет.
import { createInterface } from 'node:readline'

createInterface({ input: process.stdin }).on('line', (line) => {
  const { id, initialStones, komi, boardYSize: size, avoidMoves = [] } = JSON.parse(line)
  if (komi === 13) process.exit(1)
  const busy = new Set([...initialStones.map(([, at]) => at), ...avoidMoves.flatMap(({ moves }) => moves)])
  const move = [...'ABCDEFGHJ'].map((letter) => `${letter}${size}`).find((at) => !busy.has(at))
  const moveInfos = [
    { move, visits: 50, winrate: 0.75, scoreLead: 3.5 },
    { move: 'pass', visits: 5, winrate: 0.25, scoreLead: -4 },
  ]
  console.log(JSON.stringify({ id, moveInfos, rootInfo: { winrate: 0.7, scoreLead: 3 } }))
})
