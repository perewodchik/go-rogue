// Каким человек пришёл и каким стал: имя, сила, пройденное, партии, навыки и оформление одним событием.
import { route, topics } from '@tropa/content'
import { chosenName, getSaved, getUser, kyuOf, openGames, skillOf, useSaved } from '../model/index.ts'
import { note } from '../platform/index.ts'

/** Изменения подряд, например шаг и записка за него, попадут в один снимок. */
const PAUSE = 2000

function profileNow() {
  const state = getSaved()
  const { hero, done, games, notes, read, fix, set, since, skip } = state
  const count = (won: boolean) => games.filter((game) => game.won === won).length
  const solved = topics.flatMap((topic) => {
    const { tasks, solved } = skillOf(state, topic)
    return solved ? [`${topic.id}:${solved}/${tasks.length}`] : []
  })
  return {
    login: getUser()?.login,
    name: chosenName(),
    face: hero.face,
    kyu: kyuOf(state),
    done: route.filter(({ id }) => done[id]).length,
    of: route.length,
    games: games.length,
    won: count(true),
    lost: count(false),
    open: openGames(state).length,
    notes: notes.length,
    read: Object.keys(read).length,
    mistakes: fix.length,
    skills: solved.join(' '),
    skip,
    since,
    ...set,
  }
}

export function followProfile(): void {
  let told = ''
  let timer: ReturnType<typeof setTimeout> | undefined
  const tell = () => {
    timer = undefined
    const profile = profileNow()
    const now = JSON.stringify(profile)
    if (now === told) return
    told = now
    note('profile', profile)
  }
  tell()
  // Каждый ход партии сохраняется тоже, поэтому сначала смотрим, поменялось ли то, что в снимке.
  useSaved.subscribe((now, was) => {
    const { hero, done, games, notes, read, fix, set, skill } = now
    const isSame =
      hero === was.hero &&
      done === was.done &&
      games === was.games &&
      notes === was.notes &&
      read === was.read &&
      fix === was.fix &&
      set === was.set &&
      skill === was.skill
    if (!isSame) timer ??= setTimeout(tell, PAUSE)
  })
}
