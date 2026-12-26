// Что решать дальше: смесь тем вперемешку и задачи одной темы.
import { type ExerciseRef, type Topic, topicOfLesson } from '@tropa/content'
import type { Saved } from '../saved/types.ts'
import { evidenceOf } from './evidence.ts'
import { keyOf, problemsOf, type Question, quizOf } from './exercises.ts'
import { allSkills, isOpen, type Skill } from './skill-of.ts'

export type Random = () => number

const shuffled = <T>(list: readonly T[], random: Random): T[] =>
  list
    .map((item) => ({ item, place: random() }))
    .sort((a, b) => a.place - b.place)
    .map(({ item }) => item)

/** Вопросы темы для смеси. Вопросы с вариантами берём, только если других нет. */
function questionsFor(state: Saved, topic: Topic): Question[] {
  const quiz = quizOf(topic).filter(isOpen(state))
  const onBoard = [...problemsOf(topic).filter(isOpen(state)), ...quiz.filter((question) => !question.choice)]
  return onBoard.length ? onBoard : quiz
}

/** Сначала ошибки и то, что ещё не решали, потом решённое давно. */
function byAge(state: Saved, topic: Topic, questions: Question[], random: Random): ExerciseRef[] {
  const { ok } = evidenceOf(state, topic.id)
  const mistakes = new Set(state.fix.map(keyOf))
  const mistake = (ref: ExerciseRef) => Number(mistakes.has(keyOf(ref)))
  const solvedAt = (ref: ExerciseRef) => ok?.[keyOf(ref)] || 0
  return shuffled(
    questions.map(({ ref }) => ref),
    random,
  ).sort((a, b) => mistake(b) - mistake(a) || solvedAt(a) - solvedAt(b))
}

export function chooseTasks(state: Saved, topic: Topic, count = 5, random: Random = Math.random) {
  const problems = problemsOf(topic).filter(isOpen(state))
  const questions = problems.length ? problems : quizOf(topic).filter(isOpen(state))
  return byAge(state, topic, questions, random).slice(0, count)
}

interface Source {
  skill: Skill
  questions: Question[]
}

export function chooseMix(state: Saved, count = 8, random: Random = Math.random): ExerciseRef[] {
  const sources = allSkills(state)
    .map((skill) => ({ skill, questions: questionsFor(state, skill.topic) }))
    .filter(({ questions }) => questions.length)
  // Из одной темы смеси не выйдет.
  if (sources.length < 2) return []
  const piles = inOrder(state, sources, count, random).map(({ skill, questions }) =>
    byAge(state, skill.topic, questions, random),
  )
  const mix: ExerciseRef[] = []
  for (let round = 0; mix.length < count && piles.some((pile) => pile[round]); round++)
    for (const pile of piles) if (pile[round] && mix.length < count) mix.push(pile[round]!)
  return mix
}

/** Какая тема за какой: сначала с ошибками и с нерешённым, потом немного решённых. */
function inOrder(state: Saved, sources: Source[], count: number, random: Random): Source[] {
  const wrong = new Set(state.fix.map(({ lesson }) => topicOfLesson(lesson)?.id))
  const slip = ({ skill }: Source) => Number(wrong.has(skill.topic.id))
  const isLeft = (source: Source) => slip(source) > 0 || source.skill.solved < source.skill.tasks.length
  const all = shuffled(sources, random)
  const left = all.filter(isLeft).sort((a, b) => slip(b) - slip(a))
  const sure = all.filter((source) => !isLeft(source))
  const first = left.slice(0, sure.length ? count - 2 : count)
  return [...new Set([...first, ...sure, ...left])]
}
