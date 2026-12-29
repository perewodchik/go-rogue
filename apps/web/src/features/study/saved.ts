// Ветки, которые человек оставил на досках: последние двадцать разборов в этом браузере.
import type { Study } from '../../table/index.ts'
import { readJson, writeJson } from '../../platform/index.ts'
import { pack, type PackedTree, resume, unpack } from './pack.ts'
import { isTouched, plant, type Tree } from './tree.ts'

const KEY = 'tropa.study.trees'
const MOST = 20
interface SavedTree extends PackedTree {
  id: string
}
const read = (): SavedTree[] => {
  const list = readJson<SavedTree[]>(KEY)
  return Array.isArray(list) ? list : []
}

export function restore({ id, setup, turn, moves }: Study): Tree {
  const saved = read().find((known) => known.id === id)
  const tree = saved && unpack(saved, { setup, turn })
  return tree ? resume(tree, moves) : plant(setup, turn, moves)
}
export function keep(id: string, tree: Tree): void {
  const all = read()
  const others = all.filter((known) => known.id !== id)
  if (!isTouched(tree)) {
    if (others.length < all.length) writeJson(KEY, others)
    return
  }
  const { twigs, letters, notes, tip } = pack(tree, tree.tip)
  writeJson(KEY, [{ id, twigs, letters, notes, tip }, ...others].slice(0, MOST))
}
