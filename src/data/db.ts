/**
 * STORAGE: the only file that knows where data lives (uploaded files are next door, in files.ts).
 * To move to a real backend, replace read() and write() here; nothing else changes.
 */
import type { Database } from '../domain/types'
import { clearFiles } from './files'
import { createSeed, SEED_VERSION } from './seed'

const DB_KEY = 'hunar.db'
const USER_KEY = 'hunar.user'

let cache: Database | null = null
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((listener) => listener())

/** Storage can be blocked or full (private windows). The app then runs from memory. */
const safely = <T>(action: () => T): T | null => {
  try {
    return action()
  } catch {
    return null
  }
}

export function read(): Database {
  if (cache) return cache
  const saved = safely(() => JSON.parse(localStorage.getItem(DB_KEY) ?? 'null') as Database | null)
  if (saved?.version === SEED_VERSION) return (cache = saved)
  cache = createSeed()
  persist(cache)
  return cache
}

const persist = (db: Database) => safely(() => localStorage.setItem(DB_KEY, JSON.stringify(db)))

/** Apply a change and tell every screen about it. If `change` throws, nothing is saved. */
export function write(change: (db: Database) => Database): void {
  cache = change(read())
  persist(cache)
  notify()
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function resetDemo(): void {
  write(() => createSeed())
  void clearFiles().catch(() => {})
}

// The signed-in user is kept per browser tab, so two tabs can be two different students.
let currentUser: string | null | undefined
export function getUserId(): string | null {
  if (currentUser === undefined) currentUser = safely(() => sessionStorage.getItem(USER_KEY))
  return currentUser ?? null
}
export function setUserId(id: string | null): void {
  currentUser = id
  safely(() => (id ? sessionStorage.setItem(USER_KEY, id) : sessionStorage.removeItem(USER_KEY)))
  notify()
}

// Another tab saved something: reload it, so both sides of an exchange update live.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key !== DB_KEY && event.key !== null) return
    cache = null
    notify()
  })
}
