// Замечания, которые ещё не ушли, и черновик. Снимки большие, поэтому IndexedDB, а не localStorage.
// Названия и вид записей прежние: то, что накопилось в прототипе, не пропадёт.
import type { Draft, Note } from './types.ts'

type Store = 'notes' | 'draft' | 'sent'
const STORES: [Store, IDBObjectStoreParameters?][] = [
  ['notes', { keyPath: 'no', autoIncrement: true }],
  ['draft'],
  ['sent'],
]
/** Сколько снимков отправленных замечаний помним. */
const MOST_SENT = 60

let opening: Promise<IDBDatabase> | undefined
const database = () =>
  (opening ??= new Promise((resolve, reject) => {
    const asked = indexedDB.open('tropa-feedback', 2)
    asked.onupgradeneeded = () => {
      const { result } = asked
      for (const [name, options] of STORES)
        if (!result.objectStoreNames.contains(name)) result.createObjectStore(name, options)
    }
    asked.onsuccess = () => resolve(asked.result)
    asked.onerror = () => reject(asked.error!)
    asked.onblocked = () => reject(new Error('Хранилище занято'))
  }))

async function run<T>(
  name: Store,
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const base = await database()
  return new Promise((resolve, reject) => {
    const work = base.transaction(name, mode)
    const asked = action(work.objectStore(name))
    work.oncomplete = () => resolve(asked.result)
    work.onerror = work.onabort = () => reject(work.error!)
  })
}

/** Хранилища нет: держим до закрытия страницы. */
let memory: { notes: Note[]; last: number } | null = null
const useMemory = () => (memory ??= { notes: [], last: 0 })
export const isBoxWeak = (): boolean => !!memory

/** Возвращает номер. */
export async function addNote(note: Omit<Note, 'no'>): Promise<number> {
  if (!memory)
    try {
      return (await run('notes', 'readwrite', (store) => store.add(note))) as number
    } catch {
      useMemory()
    }
  const kept = useMemory()
  const no = ++kept.last
  kept.notes.push({ ...note, no })
  return no
}
export async function waitingNotes(): Promise<Note[]> {
  try {
    const kept = await run('notes', 'readonly', (store) => store.getAll() as IDBRequest<Note[]>)
    return [...kept, ...(memory?.notes ?? [])]
  } catch {
    return useMemory().notes
  }
}
export async function dropNote(no: number): Promise<void> {
  if (memory) memory.notes = memory.notes.filter((note) => note.no !== no)
  // Удалять нечего: тоже хорошо.
  await run('notes', 'readwrite', (store) => store.delete(no)).catch(() => {})
}

/** Сервер снимки обратно не отдаёт, поэтому последние остаются здесь: номер на сервере → картинка. */
export async function keepSentShot(no: number, shot: string): Promise<void> {
  try {
    await run('sent', 'readwrite', (store) => store.put(shot, no))
    const numbers = await run('sent', 'readonly', (store) => store.getAllKeys())
    const oldest = numbers.at(-MOST_SENT - 1)
    if (oldest !== undefined)
      await run('sent', 'readwrite', (store) => store.delete(IDBKeyRange.upperBound(oldest)))
  } catch {
    // Обойдёмся без миниатюры.
  }
}
export async function sentShots(): Promise<Map<number, string>> {
  try {
    const numbers = await run('sent', 'readonly', (store) => store.getAllKeys())
    const shots = await run('sent', 'readonly', (store) => store.getAll() as IDBRequest<string[]>)
    return new Map(numbers.map((no, i) => [no as number, shots[i]!]))
  } catch {
    return new Map()
  }
}

export const readDraft = (): Promise<Draft | undefined> =>
  run('draft', 'readonly', (store) => store.get('draft') as IDBRequest<Draft | undefined>).catch(
    () => undefined,
  )
export const writeDraft = (draft: Draft): Promise<unknown> =>
  run('draft', 'readwrite', (store) => store.put(draft, 'draft')).catch(() => {})
