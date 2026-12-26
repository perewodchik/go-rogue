// Инструмент глубокой проверки учебной программы Go-Rogue: тропа (уроки), курсы, задачи, источники и движок KataGo.
// Запуск:
//   node tools/audit-learning.ts                   — быстрый статический, методический и тактический аудит (~1 сек)
//   node tools/audit-learning.ts --katago          — полный аудит + проверка всех 268 задач/шагов через KataGo (~35 сек)
//   node tools/audit-learning.ts --chapter temple  — фильтр по главе (tea, market, temple, port, school, salon, hall или 0..6)
//   node tools/audit-learning.ts --visits 120      — глубина KataGo на позицию (по умолчанию 80)
//   node tools/audit-learning.ts --json            — машиночитаемый JSON-отчёт
import { spawn } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createInterface } from 'node:readline'
import {
  districts,
  type Lesson,
  lessons,
  type LessonStep,
  lessonSteps,
  loadManual,
  positions,
  problems,
  problemSteps,
  type SolveStep,
} from '../packages/content/src/index.ts'
import { Board, type Color, coordsOf, enclosedLand, type Point, pointAt } from '../packages/go/src/index.ts'
import { findKatago, type KatagoFiles } from '../apps/server/src/advice/places.ts'
import { type Answer, fromGtp, toGtp } from '../apps/server/src/advice/query.ts'
import { LESSONS as COURSE_LESSONS } from '../apps/web/src/features/course/lessons/index.ts'
import { framesOf, toPoint } from '../apps/web/src/features/course/positions.ts'
import { status as lifeStatus } from './life-status.mjs'

type Severity = 'error' | 'warn' | 'info'
type Category =
  | 'sources'
  | 'multi-solution'
  | 'broken-task'
  | 'slop-example'
  | 'pedagogy'

export interface Finding {
  severity: Severity
  category: Category
  scope: 'trail' | 'course' | 'problems' | 'positions' | 'ui' | 'trail-art'
  id: string
  district?: string
  title: string
  detail: string
  suggestedSources?: string[]
}

interface OwnLessonRaw {
  id: string
  sources?: string[]
  diagrams?: { rows?: string[]; text?: string }[]
  trap?: { rows?: string[]; text?: string }
  extras?: { rows?: string[]; kind: string }[]
}

const ROOT = resolve(import.meta.dirname, '..')
/** Искусственная изолированная строка камней-заглушек одного цвета («в горошек»): .O..O..O. или .O.O.O.O. */
const POLKA_ROW = /^\.*(?:O\.{1,3}){2,}O\.*$|^\.*(?:X\.{1,3}){2,}X\.*$/

function hasIsolatedPolkaRow(rows: string[] | undefined): boolean {
  if (!rows) return false
  return rows.some((row, y) => {
    if (!POLKA_ROW.test(row) || /[a-z*]/.test(row)) return false
    const stones = (row.match(/[XO]/g) ?? []).length
    if (rows.length > 13 && stones < 4) return false
    const prevEmpty = y === 0 || /^\.+$/.test(rows[y - 1]!)
    const nextEmpty = y === rows.length - 1 || /^\.+$/.test(rows[y + 1]!)
    return prevEmpty && nextEmpty
  })
}

/** Читает карту статей docs/learning/07-senseis-map.md: какие статьи Sensei's Library уже подобраны к уроку. */
function readSenseisMap(): Map<string, string[]> {
  const map = new Map<string, string[]>()
  try {
    const md = readFileSync(resolve(ROOT, 'docs/learning/07-senseis-map.md'), 'utf8')
    for (const line of md.split(/\r?\n/)) {
      const m = /^\|\s*\[([^\]]+)\]\(https:\/\/senseis\.xmp\.net\/\?[^)]+\)\s*\|\s*(.+?)\s*\|$/.exec(line)
      if (!m) continue
      const article = m[1]!
      for (const hit of m[2]!.matchAll(/\b(\d\.\d{2})\b/g)) {
        const id = hit[1]!
        const list = map.get(id) ?? []
        if (!list.includes(article)) list.push(article)
        map.set(id, list)
      }
    }
  } catch {
    // Карта необязательна для базовых проверок.
  }
  return map
}

function readOwnLessons(): Map<string, OwnLessonRaw> {
  const raw = JSON.parse(
    readFileSync(resolve(ROOT, 'packages/content/build/source/own-lessons.json'), 'utf8'),
  ) as OwnLessonRaw[]
  return new Map(raw.map((item) => [item.id, item]))
}

function districtOfLesson(lessonId: string): string | undefined {
  return districts.find((d) => d.steps.some((s) => s.kind === 'lesson' && s.id === lessonId))?.id
}

/** Проверяет, не отклоняется ли симметрично идентичный ход игрока на доске. */
function findSymmetryRejections(
  whereId: string,
  title: string,
  scope: 'trail' | 'problems',
  step: SolveStep,
  district?: string,
): Finding[] {
  const findings: Finding[] = []
  const lines = [step.line, ...step.alternatives]
  const firstLine = lines[0]
  if (!firstLine?.length) return findings
  const board = Board.from(step.position)
  const size = step.position.size
  const last = size - 1

  for (let at = 0; at < firstLine.length; at++) {
    const move = firstLine[at]!
    const col = move[0] as Color
    const pt = move.slice(1)
    if (col === step.answers && pt !== '--') {
      const stones = board.stones()
      const bSet = new Set(stones.black)
      const wSet = new Set(stones.white)
      const accepted = new Set(lines.map((l) => l[at]).filter(Boolean))

      for (let t = 1; t < 8; t++) {
        const tr = (p: Point): Point => {
          let [x, y] = coordsOf(p)
          if (t & 1) x = last - x
          if (t & 2) y = last - y
          return t & 4 ? pointAt(y, x) : pointAt(x, y)
        }
        if (
          stones.black.every((p) => bSet.has(tr(p))) &&
          stones.white.every((p) => wSet.has(tr(p))) &&
          Object.entries(step.position.labels).every(([p, label]) => step.position.labels[tr(p)] === label)
        ) {
          const sym = `${col}${tr(pt)}`
          if (!accepted.has(sym)) {
            findings.push({
              severity: 'error',
              category: 'multi-solution',
              scope,
              id: whereId,
              district,
              title,
              detail: `Ход ${at + 1}: принимается только ${move}, а симметрично тождественный ход ${sym} засчитывается как ошибка.`,
            })
            break
          }
        }
      }
    }
    board.play({ color: col, point: pt === '--' ? null : pt })
  }
  return findings
}

/** Проверяет мёртвые ветки ответов соперника в solve.tsx (lines.find всегда выбирает первый ответ соперника). */
function findDeadOpponentBranches(
  whereId: string,
  title: string,
  scope: 'trail' | 'problems',
  step: SolveStep,
  district?: string,
): Finding[] {
  const lines = [step.line, ...step.alternatives]
  if (lines.length < 2) return []
  const maxLen = Math.max(...lines.map((l) => l.length))
  for (let at = 0; at < maxLen; at++) {
    const byPrefix = new Map<string, Set<string>>()
    for (const line of lines) {
      const mv = line[at]
      if (!mv || mv[0] === step.answers) continue
      const prefix = line.slice(0, at).join(' ')
      const set = byPrefix.get(prefix) ?? new Set<string>()
      set.add(mv)
      byPrefix.set(prefix, set)
    }
    for (const [prefix, replies] of byPrefix) {
      if (replies.size > 1) {
        return [
          {
            severity: 'warn',
            category: 'broken-task',
            scope,
            id: whereId,
            district,
            title,
            detail: `В alternatives записаны разные ответы соперника после [${prefix || 'старта'}]: ${[...replies].join(' / ')}, но solve.tsx всегда играет только первый.`,
          },
        ]
      }
    }
  }
  return []
}

/** Точный перебор малых закрытых фигур через tools/life-status.mjs. */
function checkSmallLifeAndDeath(
  whereId: string,
  title: string,
  scope: 'trail' | 'problems',
  step: SolveStep,
  district?: string,
): Finding[] {
  const findings: Finding[] = []
  const lines = [step.line, ...step.alternatives]
  const first = lines[0]?.[0]
  if (!first || first[0] !== step.answers) return findings
  const pos = step.position
  const board = Board.from(pos)
  const stones = board.stones()
  if (!stones.black.length || !stones.white.length) return findings

  for (const targetCol of ['B', 'W'] as const) {
    const targetPts = targetCol === 'B' ? stones.black : stones.white
    const wallPts = targetCol === 'B' ? stones.white : stones.black
    if (targetPts.length > 7) continue
    const coords = targetPts.map(coordsOf)
    const minX = Math.min(...coords.map((c) => c[0]))
    const maxX = Math.max(...coords.map((c) => c[0]))
    const minY = Math.min(...coords.map((c) => c[1]))
    const maxY = Math.max(...coords.map((c) => c[1]))
    const x0 = minX <= 1 ? 0 : minX - 1
    const x1 = maxX >= pos.size - 2 ? pos.size - 1 : maxX + 1
    const y0 = minY <= 1 ? 0 : minY - 1
    const y1 = maxY >= pos.size - 2 ? pos.size - 1 : maxY + 1

    const wallSet = new Set(wallPts)
    const targetSet = new Set(targetPts)
    const seen = new Set(targetPts)
    const queue = [...targetPts]
    let leaked = false
    let emptyCount = 0
    while (queue.length) {
      const p = queue.pop()!
      const [px, py] = coordsOf(p)
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const) {
        const nx = px + dx
        const ny = py + dy
        if (nx < 0 || ny < 0 || nx >= pos.size || ny >= pos.size) continue
        const np = pointAt(nx, ny)
        if (wallSet.has(np) || seen.has(np)) continue
        if (nx < x0 || nx > x1 || ny < y0 || ny > y1) {
          leaked = true
          break
        }
        seen.add(np)
        if (!targetSet.has(np)) emptyCount++
        queue.push(np)
      }
      if (leaked || seen.size > 9 || emptyCount > 6) break
    }
    if (leaked || seen.size > 9 || emptyCount > 6 || emptyCount === 0) continue

    const rows: string[] = []
    for (let y = y0; y <= y1; y++) {
      let row = ''
      for (let x = x0; x <= x1; x++) {
        const p = pointAt(x, y)
        row += !seen.has(p) ? 'O' : targetSet.has(p) ? 'X' : '.'
      }
      rows.push(row)
    }
    try {
      const solved = lifeStatus(rows)
      const validXY = step.answers === targetCol ? solved.saves : solved.kills
      const validPts = validXY.map(([dx, dy]: [number, number]) => pointAt(x0 + dx, y0 + dy))
      const acceptedPts = new Set(lines.map((l) => l[0]?.slice(1)).filter(Boolean))
      if (validPts.length > 0) {
        const missing = validPts.filter((p: Point) => !acceptedPts.has(p))
        const wrong = [...acceptedPts].filter((p) => !validPts.includes(p!))
        if (wrong.length > 0) {
          findings.push({
            severity: 'error',
            category: 'broken-task',
            scope,
            id: whereId,
            district,
            title,
            detail: `Точный перебор (${solved.name}): принятый ответ ${wrong.join(', ')} не решает задачу (верные: [${validPts.join(', ')}]).`,
          })
        } else if (missing.length > 0) {
          findings.push({
            severity: 'error',
            category: 'multi-solution',
            scope,
            id: whereId,
            district,
            title,
            detail: `Точный перебор (${solved.name}): не засчитываются равноценные решающие ходы [${missing.join(', ')}] (приняты только [${[...acceptedPts].join(', ')}]).`,
          })
        }
      }
    } catch {
      // Пропускаем схемы вне ограничений перебора.
    }
  }
  return findings
}

function auditUIAndArt(): Finding[] {
  const findings: Finding[] = []
  const lessonUi = readFileSync(resolve(ROOT, 'apps/web/src/features/lesson/lesson.tsx'), 'utf8')
  const showUi = readFileSync(resolve(ROOT, 'apps/web/src/features/lesson/show.tsx'), 'utf8')
  const stepAboutUi = readFileSync(resolve(ROOT, 'apps/web/src/features/trail/StepAbout.tsx'), 'utf8')
  const problemsUi =
    readFileSync(resolve(ROOT, 'apps/web/src/features/lesson/problems.tsx'), 'utf8') +
    readFileSync(resolve(ROOT, 'apps/web/src/features/lesson/solve.tsx'), 'utf8')

  if (!/\bsources\b/.test(lessonUi) && !/\bsources\b/.test(showUi) && !/\bsources\b/.test(stepAboutUi)) {
    findings.push({
      severity: 'error',
      category: 'sources',
      scope: 'ui',
      id: 'ui:lesson-sources',
      title: 'Источники уроков тропы скрыты в интерфейсе',
      detail:
        'Поле lesson.sources нигде не рендерится ни в LessonScreen, ни в StepAbout.tsx — у уроков нет ссылки на оригинал.',
    })
  }
  if (!/\bsource\b/.test(problemsUi)) {
    findings.push({
      severity: 'error',
      category: 'sources',
      scope: 'ui',
      id: 'ui:problem-source',
      title: 'Источники задач (problem.source) скрыты в интерфейсе',
      detail: 'Экран решения задач никогда не показывает problem.source.',
    })
  }

  const MARKET_ONLY_LOOKS = new Set([
    'bike',
    'tent',
    'tiles',
    'pots',
    'scales',
    'spools',
    'ladder',
    'board',
  ])
  for (const d of districts) {
    if (d.id === 'tea' || d.id === 'market') continue
    const alien = d.branches.filter((b) => MARKET_ONLY_LOOKS.has(b.look))
    if (alien.length > 0) {
      findings.push({
        severity: 'warn',
        category: 'slop-example',
        scope: 'trail-art',
        id: `art:${d.id}`,
        district: d.id,
        title: `Район «${d.name}»: чужеродные/скопированные предметы у веток (${alien.length} из ${d.branches.length})`,
        detail: `Использованы рыночные сцены: ${alien.map((b) => `${b.at} «${b.title}» → ${b.look}`).join(', ')}.`,
      })
    }
  }
  return findings
}

function auditTrailLessons(senseisMap: Map<string, string[]>, ownMap: Map<string, OwnLessonRaw>): Finding[] {
  const findings: Finding[] = []
  const tableController = readFileSync(resolve(ROOT, 'apps/web/src/table/TableController.ts'), 'utf8')
  const handlesPass = /point === '--'/.test(tableController)

  for (const lesson of lessons) {
    const district = districtOfLesson(lesson.id)
    const own = ownMap.get(lesson.id)
    const steps = lessonSteps(lesson)
    const mapped = senseisMap.get(lesson.id) ?? []

    if (!lesson.sources.length) {
      findings.push({
        severity: 'error',
        category: 'sources',
        scope: 'trail',
        id: lesson.id,
        district,
        title: lesson.title,
        detail: own
          ? `Собственный урок из own-lessons.json без единой ссылки на источник (sources: []).${mapped.length ? ` В карте статей 07-senseis-map.md для него уже указаны: ${mapped.join(', ')}.` : ''}`
          : 'Урок без ссылок на источники (sources: []).',
        ...(mapped.length && { suggestedSources: mapped }),
      })
    }

    if (own) {
      const hasPolka =
        (own.diagrams ?? []).some((d) => hasIsolatedPolkaRow(d.rows)) ||
        hasIsolatedPolkaRow(own.trap?.rows) ||
        (own.extras ?? []).some((e) => hasIsolatedPolkaRow(e.rows))
      if (hasPolka) {
        findings.push({
          severity: 'error',
          category: 'slop-example',
          scope: 'trail',
          id: lesson.id,
          district,
          title: lesson.title,
          detail:
            'На доске расставлены искусственные одиночные камни-заглушки «в горошек» (.O..O..O. / .O.O.O.), которых не бывает в партиях и источниках.',
        })
      }
    }

    const solves = steps.filter((s): s is SolveStep => s.kind === 'solve')
    if (solves.length === 0) {
      findings.push({
        severity: 'warn',
        category: 'pedagogy',
        scope: 'trail',
        id: lesson.id,
        district,
        title: lesson.title,
        detail:
          'В уроке нет ни одного самостоятельного хода на доске (solve = 0): только просмотр диаграмм и текстовый вопрос.',
      })
    }

    if (!lesson.trap) {
      findings.push({
        severity: 'info',
        category: 'pedagogy',
        scope: 'trail',
        id: lesson.id,
        district,
        title: lesson.title,
        detail:
          'Отсутствует контрпример trap («Осторожно»), обязательный по docs/learning/README.md (Шаг 3).',
      })
    }

    if (!(problems[lesson.id]?.length ?? 0)) {
      findings.push({
        severity: 'info',
        category: 'pedagogy',
        scope: 'trail',
        id: lesson.id,
        district,
        title: lesson.title,
        detail: 'К уроку не привязано ни одной тренировочной задачи в problems.json.',
      })
    }

    const shownBoards: { idx: number; b: string; w: string; mv: string | undefined }[] = []

    steps.forEach((step: LessonStep, index: number) => {
      const pos = step.position
      if (step.kind === 'show') {
        shownBoards.push({
          idx: index,
          b: [...pos.black].sort().join(','),
          w: [...pos.white].sort().join(','),
          mv: pos.moves[0],
        })
      }

      if (!handlesPass && step.kind === 'show' && pos.moves.some((mv) => mv.endsWith('--'))) {
        findings.push({
          severity: 'error',
          category: 'broken-task',
          scope: 'trail',
          id: `${lesson.id}#step-${index + 1}`,
          district,
          title: lesson.title,
          detail: `Шаг показа ${index + 1} содержит пас (${pos.moves.join(' ')}): TableController.put('--') возвращает -1.`,
        })
      }

      const hasMoves =
        pos.moves.length > 0 ||
        (step.kind === 'solve' && step.line.length > 0) ||
        (step.kind === 'choice' && step.before.length > 0)
      const hasLabels = Object.keys(pos.labels).length > 0 || pos.marks.length > 0
      const intentionalEmptyStart =
        lesson.id === '0.20' &&
        step.kind === 'choice' &&
        step.question.includes('Вы сели за доску')
      if (!pos.black.length && !pos.white.length && !hasMoves && !hasLabels && !intentionalEmptyStart) {
        findings.push({
          severity: 'warn',
          category: 'slop-example',
          scope: 'trail',
          id: `${lesson.id}#step-${index + 1}`,
          district,
          title: lesson.title,
          detail: `Шаг ${index + 1} (${step.kind}) показывает полностью пустую доску без камней рядом с вопросом.`,
        })
      }

      if (step.kind === 'solve') {
        const keyB = [...pos.black].sort().join(',')
        const keyW = [...pos.white].sort().join(',')
        const verbatim = shownBoards.find(
          (sh) =>
            (pos.black.length > 0 || pos.white.length > 0) &&
            sh.b === keyB &&
            sh.w === keyW &&
            sh.mv === step.line[0],
        )
        if (verbatim) {
          findings.push({
            severity: 'warn',
            category: 'pedagogy',
            scope: 'trail',
            id: `${lesson.id}#step-${index + 1}`,
            district,
            title: lesson.title,
            detail: `Попугайное задание: шаг ${index + 1} повторяет диаграмму шага ${verbatim.idx + 1} один в один (${step.line[0]}) без поворота и смены цвета.`,
          })
        }

        findings.push(
          ...findSymmetryRejections(`${lesson.id}#step-${index + 1}`, lesson.title, 'trail', step, district),
          ...findDeadOpponentBranches(
            `${lesson.id}#step-${index + 1}`,
            lesson.title,
            'trail',
            step,
            district,
          ),
          ...checkSmallLifeAndDeath(`${lesson.id}#step-${index + 1}`, lesson.title, 'trail', step, district),
        )
      }

      if (pos.territory) {
        const board = Board.from(pos)
        const land = enclosedLand(board)
        if (!land.B.length && !land.W.length) {
          findings.push({
            severity: 'error',
            category: 'broken-task',
            scope: 'trail',
            id: `${lesson.id}#step-${index + 1}`,
            district,
            title: lesson.title,
            detail: 'У диаграммы включён показ территории (territory: true), но ни одна область не закрыта.',
          })
        }
      }
    })
  }

  return findings
}

function auditProblems(): Finding[] {
  const findings: Finding[] = []

  for (const [lessonId, list] of Object.entries(problems)) {
    const district = districtOfLesson(lessonId)
    const steps = problemSteps(lessonId)

    list.forEach((problem, index) => {
      const whereId = `${lessonId}:${problem.id}`
      if (!problem.source) {
        findings.push({
          severity: 'error',
          category: 'sources',
          scope: 'problems',
          id: whereId,
          district,
          title: problem.task,
          detail: 'У задачи не указан первоисточник (source пуст).',
        })
      }

      const step = steps[index]
      if (step) {
        findings.push(
          ...findSymmetryRejections(whereId, problem.task, 'problems', step, district),
          ...findDeadOpponentBranches(whereId, problem.task, 'problems', step, district),
          ...checkSmallLifeAndDeath(whereId, problem.task, 'problems', step, district),
        )
      }

      if (problem.line.length === 1 && problem.alternatives.length === 0) {
        const b0 = Board.from(problem)
        const col = problem.line[0]![0] as Color
        const pt = problem.line[0]!.slice(1)
        const testBoard = b0.copy()
        const res = testBoard.play({ color: col, point: pt })
        if (res.ok && res.captured.length > 0) {
          const otherCaptures: string[] = []
          for (let x = 0; x < problem.size; x++) {
            for (let y = 0; y < problem.size; y++) {
              const q = pointAt(x, y)
              if (q === pt || b0.at(q)) continue
              const b1 = b0.copy()
              const r1 = b1.play({ color: col, point: q })
              if (r1.ok && r1.captured.length >= res.captured.length) {
                otherCaptures.push(`${col}${q} (снимает ${r1.captured.length})`)
              }
            }
          }
          if (otherCaptures.length > 0) {
            findings.push({
              severity: 'error',
              category: 'multi-solution',
              scope: 'problems',
              id: whereId,
              district,
              title: problem.task,
              detail: `Принимается только ${problem.line[0]} (снимает ${res.captured.length}), хотя на доске есть другой немедленный захват: ${otherCaptures.join(', ')}.`,
            })
          }
        }
      }
    })
  }
  return findings
}

function auditCourses(): Finding[] {
  const findings: Finding[] = []
  const practiceUi = readFileSync(resolve(ROOT, 'apps/web/src/features/course/Practice.tsx'), 'utf8')
  const supportsSymmetricPick = /findSymmetricAnswer/.test(practiceUi)

  for (const lesson of COURSE_LESSONS) {
    if (!lesson.articles.length) {
      findings.push({
        severity: 'error',
        category: 'sources',
        scope: 'course',
        id: `course:${lesson.id}`,
        title: `Курс «Первые 20 ходов» — ${lesson.title}`,
        detail: 'Не указаны статьи-источники (articles: []).',
      })
    }

    const allTexts = [
      lesson.lead,
      ...lesson.chapters.flatMap((c) => [...c.text, ...c.blocks.flatMap((b) => b.text)]),
    ].join(' ')
    if (
      /профессионалов 9 дана/i.test(allTexts) &&
      !/Honinbo|Meijin|Kisei|Lee|Cho|Go Seigen|\d{4}/i.test(allTexts)
    ) {
      findings.push({
        severity: 'info',
        category: 'sources',
        scope: 'course',
        id: `course:${lesson.id}`,
        title: `Курс «${lesson.title}»: анонимная партия из Joe’s Go Database`,
        detail:
          'Позиция ссылается на «партию двух профессионалов 9 дана» из Joe’s Go Database без имён или года.',
      })
    }

    for (const chapter of lesson.chapters) {
      for (const block of chapter.blocks) {
        const frames = framesOf(block.figure.setup, block.figure.line)
        if (!frames.length) {
          findings.push({
            severity: 'error',
            category: 'broken-task',
            scope: 'course',
            id: `course:${lesson.id}`,
            title: `Курс «${lesson.title}» — ${block.title}`,
            detail: 'Не удалось построить позицию диаграммы.',
          })
        }
      }
    }

    if (!supportsSymmetricPick) {
      lesson.tasks.forEach((task, ti) => {
        const f0 = framesOf(task.setup)[0]!
        const bSet = new Set(f0.black)
        const wSet = new Set(f0.white)
        const last = 18
        const allPts = new Set(task.answers.map((a) => toPoint(a.point)))
        const goodAnswers = task.answers.filter((a) => a.grade === 'good')

        for (const ans of goodAnswers) {
          const gp = toPoint(ans.point)
          for (let t = 1; t < 8; t++) {
            const tr = (p: Point): Point => {
              let [x, y] = coordsOf(p)
              if (t & 1) x = last - x
              if (t & 2) y = last - y
              return t & 4 ? pointAt(y, x) : pointAt(x, y)
            }
            if (f0.black.every((p) => bSet.has(tr(p))) && f0.white.every((p) => wSet.has(tr(p)))) {
              const sym = tr(gp)
              if (!allPts.has(sym)) {
                findings.push({
                  severity: 'warn',
                  category: 'multi-solution',
                  scope: 'course',
                  id: `course:${lesson.id}#task-${ti + 1}`,
                  title: `Курс «${lesson.title}», задача ${ti + 1}`,
                  detail: `Ход ${ans.point} (${gp}) помечен как лучший, но симметрично идентичный пункт (${toGtp(sym, 19)}) не нажимается на доске.`,
                })
                break
              }
            }
          }
        }
      })
    }
  }

  return findings
}

async function auditBookAndPositions(): Promise<Finding[]> {
  const findings: Finding[] = []
  await loadManual()
  const lessonByTitle = new Set<string>(lessons.map((l: Lesson) => l.title))

  positions.forEach((pos, idx) => {
    if (!lessonByTitle.has(pos.lesson)) {
      findings.push({
        severity: 'error',
        category: 'pedagogy',
        scope: 'positions',
        id: `position:${idx}`,
        title: pos.title,
        detail: `Позиция ссылается на несуществующий урок «${pos.lesson}».`,
      })
    }
  })

  return findings
}

/** Глубокая проверка через движок KataGo: ищет незасчитываемые вторые решения и сломанные позиции-фрагменты. */
async function auditWithKatago(
  files: KatagoFiles,
  visits: number,
  chapterFilter?: string,
): Promise<Finding[]> {
  const findings: Finding[] = []
  const config = resolve(ROOT, 'apps/server/src/advice/katago.cfg')
  const [cmd, first] = /\.m?js$/.test(files.program) ? [process.execPath, [files.program]] : [files.program, []]
  const child = spawn(cmd, [...first, 'analysis', '-config', config, '-model', files.model], {
    stdio: ['pipe', 'pipe', 'ignore'],
  })
  const rl = createInterface({ input: child.stdout })
  const pending = new Map<string, (ans: Answer) => void>()
  rl.on('line', (line) => {
    try {
      const msg = JSON.parse(line) as Answer
      if (msg.id && pending.has(msg.id)) {
        pending.get(msg.id)!(msg)
        pending.delete(msg.id)
      }
    } catch {
      // Строки инициализации движка пропускаем.
    }
  })

  interface EvalTask {
    scope: 'trail' | 'problems'
    id: string
    district?: string
    title: string
    step: SolveStep
  }

  const tasks: EvalTask[] = []
  for (const l of lessons) {
    const district = districtOfLesson(l.id)
    if (chapterFilter && district !== chapterFilter) continue
    lessonSteps(l).forEach((s, idx) => {
      if (s.kind === 'solve' && s.line[0]?.[0] === s.answers && s.line[0].slice(1) !== '--') {
        tasks.push({
          scope: 'trail',
          id: `${l.id}#step-${idx + 1}`,
          district,
          title: `${l.title} (${s.task ?? s.goal ?? ''})`,
          step: s,
        })
      }
    })
  }
  for (const [lid, list] of Object.entries(problems)) {
    const district = districtOfLesson(lid)
    if (chapterFilter && district !== chapterFilter) continue
    problemSteps(lid).forEach((s, idx) => {
      if (s.line[0]?.[0] === s.answers && s.line[0].slice(1) !== '--') {
        tasks.push({
          scope: 'problems',
          id: `${lid}:${list[idx]!.id}`,
          district,
          title: list[idx]!.task,
          step: s,
        })
      }
    })
  }

  const targetNeighborhood = (pos: SolveStep['position'], firstPt: Point): string[] => {
    const [tx, ty] = coordsOf(firstPt)
    const occupied = new Set([...pos.black, ...pos.white])
    const near: string[] = []
    for (let x = 0; x < pos.size; x++) {
      for (let y = 0; y < pos.size; y++) {
        const p = pointAt(x, y)
        if (!occupied.has(p) && Math.max(Math.abs(x - tx), Math.abs(y - ty)) <= 3) {
          near.push(toGtp(p, pos.size))
        }
      }
    }
    return near
  }

  const results = await Promise.all(
    tasks.map(
      (task, i) =>
        new Promise<{ task: EvalTask; ans: Answer }>((done) => {
          const id = String(i + 1)
          pending.set(id, (ans) => done({ task, ans }))
          const pos = task.step.position
          const allow = targetNeighborhood(pos, task.step.line[0]!.slice(1))
          const query = {
            id,
            boardXSize: pos.size,
            boardYSize: pos.size,
            initialStones: [
              ...pos.black.map((p) => ['B', toGtp(p, pos.size)]),
              ...pos.white.map((p) => ['W', toGtp(p, pos.size)]),
            ],
            initialPlayer: task.step.answers,
            moves: [],
            komi: 6.5,
            rules: {
              ko: 'SIMPLE',
              scoring: 'AREA',
              tax: 'NONE',
              suicide: false,
              hasButton: false,
              whiteHandicapBonus: '0',
              friendlyPassOk: true,
            },
            maxVisits: visits,
            allowMoves: [{ player: task.step.answers, moves: allow, untilDepth: 1 }],
          }
          child.stdin.write(`${JSON.stringify(query)}\n`)
        }),
    ),
  )

  child.kill()

  for (const { task, ans } of results) {
    if (!ans.moveInfos?.length) continue
    const size = task.step.position.size
    const accepted = new Set(
      [task.step.line[0], ...task.step.alternatives.map((a) => a[0])]
        .filter(Boolean)
        .map((m) => m!.slice(1)),
    )
    const infos = ans.moveInfos
      .map((mi) => ({
        pt: fromGtp(mi.move, size),
        gtp: mi.move,
        visits: mi.visits,
        win: mi.winrate,
        lead: mi.scoreLead,
      }))
      .filter((mi): mi is typeof mi & { pt: Point } => mi.pt !== null)

    const best = infos[0]
    if (!best) continue
    const bestAcc = infos.find((mi) => accepted.has(mi.pt))

    if (!bestAcc) {
      findings.push({
        severity: 'error',
        category: 'broken-task',
        scope: task.scope,
        id: task.id,
        district: task.district,
        title: task.title,
        detail: `KataGo: принятый ответ [${[...accepted].map((p) => toGtp(p, size)).join(', ')}] даже не входит в топ ходов рядом с группой — лучший ход ${best.gtp} (${best.pt}, оценка ${best.lead.toFixed(1)}).`,
      })
      continue
    }

    if (!accepted.has(best.pt) && (best.lead - bestAcc.lead >= 2.0 || best.win - bestAcc.win >= 0.12)) {
      findings.push({
        severity: 'warn',
        category: 'broken-task',
        scope: task.scope,
        id: task.id,
        district: task.district,
        title: task.title,
        detail: `KataGo видит рядом ход ${best.gtp} (${best.pt}) заметно сильнее принятого ${bestAcc.gtp} (+${(best.lead - bestAcc.lead).toFixed(1)} очка) — проверьте закрытость внешней стенки и условие задачи.`,
      })
      continue
    }

    const worst = infos.at(-1)!
    const spread = Math.max(bestAcc.lead - worst.lead, (bestAcc.win - worst.win) * 20)
    if (spread >= 1.5) {
      const alts = infos.filter(
        (mi) =>
          !accepted.has(mi.pt) &&
          mi.visits >= 8 &&
          bestAcc.lead - mi.lead <= 0.6 &&
          bestAcc.win - mi.win <= 0.035,
      )
      if (alts.length) {
        findings.push({
          severity: 'error',
          category: 'multi-solution',
          scope: task.scope,
          id: task.id,
          district: task.district,
          title: task.title,
          detail: `KataGo: не засчитывается второе равноценное решение [${alts.map((a) => `${a.gtp}/${a.pt} (Δ=${(a.lead - bestAcc.lead).toFixed(2)})`).join(', ')}], принимается только [${[...accepted].map((p) => `${toGtp(p, size)}/${p}`).join(', ')}].`,
        })
      }
    }
  }

  return findings
}

function parseArgs(argv: string[]) {
  let chapter: string | undefined
  let json = false
  let katago = false
  let visits = 80
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--json') json = true
    else if (argv[i] === '--katago') katago = true
    else if (argv[i] === '--visits' && argv[i + 1]) visits = Math.max(16, Number(argv[++i]) || 80)
    else if (argv[i] === '--chapter' && argv[i + 1]) chapter = argv[++i]
  }
  if (chapter !== undefined && /^\d+$/.test(chapter)) {
    const num = Number(chapter)
    const byStage = districts.find((d) => d.stage === num)
    if (byStage) chapter = byStage.id
  }
  return { chapter, json, katago, visits }
}

async function main() {
  const { chapter, json, katago, visits } = parseArgs(process.argv.slice(2))
  const senseisMap = readSenseisMap()
  const ownMap = readOwnLessons()

  const all: Finding[] = [
    ...auditUIAndArt(),
    ...auditTrailLessons(senseisMap, ownMap),
    ...auditProblems(),
    ...auditCourses(),
    ...(await auditBookAndPositions()),
  ]

  if (katago) {
    const files = findKatago()
    if (!files) {
      console.error('KataGo не найден (установите через npm run katago). Запускаю без движка.')
    } else {
      if (!json) console.log(`Запуск проверки позиций через KataGo (${visits} просмотров на задачу)...`)
      all.push(...(await auditWithKatago(files, visits, chapter)))
    }
  }

  const filtered = chapter ? all.filter((f) => f.district === chapter || f.scope === 'ui') : all

  if (json) {
    console.log(JSON.stringify({ total: filtered.length, findings: filtered }, null, 2))
    return
  }

  console.log('====================================================================')
  console.log(' АУДИТ ПРОГРАММЫ GO-ROGUE: ТРОПА, КУРСЫ, ЗАДАЧИ, ИСТОЧНИКИ И ДВИЖОК')
  console.log('====================================================================\n')

  console.log('Сводка по главам тропы:')
  for (const [idx, d] of districts.entries()) {
    const dLessons = d.steps
      .filter((s) => s.kind === 'lesson')
      .map((s) => lessons.find((l) => l.id === s.id)!)
    const noSrc = dLessons.filter((l) => !l.sources.length).length
    const noSolve = dLessons.filter((l) => !lessonSteps(l).some((s) => s.kind === 'solve')).length
    const noTrap = dLessons.filter((l) => !l.trap).length
    const noProbs = dLessons.filter((l) => !(problems[l.id]?.length ?? 0)).length
    const polka = dLessons.filter((l) => {
      const own = ownMap.get(l.id)
      return (
        !!own &&
        ((own.diagrams ?? []).some((x) => hasIsolatedPolkaRow(x.rows)) ||
          hasIsolatedPolkaRow(own.trap?.rows) ||
          (own.extras ?? []).some((x) => hasIsolatedPolkaRow(x.rows)))
      )
    }).length
    console.log(
      `  Глава ${idx + 1} (${d.id.padEnd(6)} · «${d.name}»): уроков ${String(dLessons.length).padStart(2)} | без источников: ${String(noSrc).padStart(2)} | камни-горошек: ${String(polka).padStart(2)} | без хода на доске (solve=0): ${String(noSolve).padStart(2)} | без контрпримера: ${String(noTrap).padStart(2)} | без задач: ${String(noProbs).padStart(2)}`,
    )
  }

  const bySeverity = {
    error: filtered.filter((f) => f.severity === 'error'),
    warn: filtered.filter((f) => f.severity === 'warn'),
    info: filtered.filter((f) => f.severity === 'info'),
  }

  console.log(
    `\nНайдено замечаний${chapter ? ` (фильтр: ${chapter})` : ''}${katago ? ' [с KataGo]' : ' [добавьте --katago для проверки движком]'}: критичных (error) = ${bySeverity.error.length}, важных (warn) = ${bySeverity.warn.length}, методических (info) = ${bySeverity.info.length}\n`,
  )

  const printGroup = (label: string, list: Finding[], limit = chapter ? 200 : 45) => {
    if (!list.length) return
    console.log(`--- ${label} (${list.length}) ---`)
    for (const item of list.slice(0, limit)) {
      const tag = `[${item.scope}/${item.category}] ${item.id}`
      console.log(`• ${tag} (${item.title}): ${item.detail}`)
    }
    if (list.length > limit) {
      console.log(
        `  ... и ещё ${list.length - limit} (запустите с --chapter <район> или --json для полного списка)`,
      )
    }
    console.log('')
  }

  printGroup(
    'НЕЗАСЧИТАННЫЕ ВТОРЫЕ РЕШЕНИЯ И СТРАННОСТИ ПОЗИЦИЙ (multi-solution / broken-task)',
    filtered.filter((f) => f.category === 'multi-solution' || f.category === 'broken-task'),
  )
  printGroup(
    'ОТСЕБЯТИНА И НЕЙРОСЛОП-ПРИМЕРЫ (sources / slop-example)',
    filtered.filter((f) => f.category === 'sources' || f.category === 'slop-example'),
  )
  printGroup(
    'МЕТОДИКА И ПОПУГАЙНЫЕ ЗАДАНИЯ (pedagogy, без info)',
    filtered.filter((f) => f.category === 'pedagogy' && f.severity !== 'info'),
  )
  if (chapter) {
    printGroup('ОТСУТСТВУЮЩИЕ КОНТРПРИМЕРЫ И ЗАДАЧИ (info)', bySeverity.info)
  }
}

await main()
