import { validateSave, type GameState } from './sim'

export type Slot = 1 | 2 | 3
export interface SaveSlot {
  id: Slot
  stamp: number
  savedAt: string
  state: GameState
  previous: GameState | null
}
export class SaveConflict extends Error {}
let connection: Promise<IDBDatabase> | undefined

function database() {
  if (!connection) {
    connection = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('maverick-studios', 1)
      request.onupgradeneeded = () => request.result.createObjectStore('careers', { keyPath: 'id' })
      request.onsuccess = () => {
        request.result.onversionchange = () => {
          request.result.close()
          connection = undefined
        }
        resolve(request.result)
      }
      request.onerror = () => {
        connection = undefined
        reject(request.error)
      }
      request.onblocked = () => {
        connection = undefined
        reject(new Error('Close other game tabs to open the save database.'))
      }
    })
  }
  return connection
}

export function preferredSlot(): Slot {
  try {
    const n = Number(localStorage.getItem('maverick.active'))
    return n === 2 || n === 3 ? n : 1
  } catch {
    return 1
  }
}
export function rememberSlot(slot: Slot) {
  try {
    localStorage.setItem('maverick.active', String(slot))
  } catch {
    /* Saves remain in IndexedDB. */
  }
}
export async function loadSlots(): Promise<SaveSlot[]> {
  const db = await database()
  return new Promise((resolve, reject) => {
    const request = db.transaction('careers').objectStore('careers').getAll()
    request.onerror = () => reject(request.error)
    request.onsuccess = () => resolve(request.result)
  })
}
export function restore(record: SaveSlot) {
  if (validateSave(record.state)) return record.state
  if (validateSave(record.previous)) return record.previous
  throw new Error('This career could not be restored. Import an exported career or choose an empty slot.')
}
export async function storeSlot(id: Slot, expected: number, state: GameState): Promise<SaveSlot> {
  const db = await database()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('careers', 'readwrite')
    const store = tx.objectStore('careers')
    const request = store.get(id)
    let saved: SaveSlot
    let error: Error | undefined
    request.onsuccess = () => {
      const current = request.result as SaveSlot | undefined
      if ((current?.stamp ?? 0) !== expected) {
        error = new SaveConflict(
          'Another tab saved this career. Export your changes or reload the newer save.',
        )
        tx.abort()
        return
      }
      saved = {
        id,
        stamp: expected + 1,
        savedAt: new Date().toISOString(),
        state,
        previous: current && validateSave(current.state) ? current.state : (current?.previous ?? null),
      }
      store.put(saved)
    }
    tx.oncomplete = () => resolve(saved)
    tx.onerror = tx.onabort = () =>
      reject(error ?? tx.error ?? new Error('Browser storage is unavailable. Export this career to keep it.'))
  })
}
export function downloadCareer(state: GameState) {
  const data = new Blob([JSON.stringify(state)], { type: 'application/json' })
  const url = URL.createObjectURL(data)
  const a = document.createElement('a')
  a.href = url
  a.download = `${state.studioName.replace(/[^a-z0-9_-]+/gi, '-').toLowerCase()}-week-${state.weekIndex + 1}.json`
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1500)
}
export async function readImport(file: File): Promise<GameState> {
  if (file.size > 25 * 1024 * 1024) throw new Error('Choose a career file smaller than 25 MB.')
  let parsed: unknown
  try {
    parsed = JSON.parse(await file.text())
  } catch {
    throw new Error('This file contains invalid JSON.')
  }
  if (!validateSave(parsed))
    throw new Error('This career uses an unsupported format or contains inconsistent game data.')
  return parsed
}
