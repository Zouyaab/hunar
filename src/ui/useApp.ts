import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { isAiLive } from '../ai/client'
import { getUserId, read, subscribe } from '../data/db'
import { allSkills } from '../data/services'

/** Current data, the signed-in student, and quick lookups. Re-renders whenever data changes. */
export function useApp() {
  const db = useSyncExternalStore(subscribe, read)
  const userId = useSyncExternalStore(subscribe, getUserId)
  return useMemo(() => {
    const skills = allSkills(db)
    const byId = new Map(skills.map((s) => [s.id, s]))
    const people = new Map(db.students.map((s) => [s.id, s]))
    return {
      db,
      skills,
      me: userId ? people.get(userId) : undefined,
      skill: (id: string) => byId.get(id),
      skillName: (id: string) => byId.get(id)?.name ?? 'Unknown skill',
      student: (id: string) => people.get(id),
    }
  }, [db, userId])
}

let aiStatus: Promise<boolean> | undefined
/** null while checking, then whether live AI is available. */
export function useAiLive(): boolean | null {
  const [live, setLive] = useState<boolean | null>(null)
  useEffect(() => {
    aiStatus ??= isAiLive()
    void aiStatus.then(setLive)
  }, [])
  return live
}

export function useTitle(title: string) {
  useEffect(() => {
    document.title = `${title} · Hunar`
  }, [title])
}
