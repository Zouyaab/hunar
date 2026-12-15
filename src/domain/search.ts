/** Marketplace search. A student matches when ONE of their skills passes every skill filter. */
import type { CategoryId, Level, Skill, SlotId, Student } from './types'

export interface Filters {
  text: string
  category: CategoryId | ''
  /** Minimum level */
  level: Level | 0
  slot: SlotId | ''
}

export function searchStudents(students: Student[], filters: Filters, skill: (id: string) => Skill | undefined): Student[] {
  const text = filters.text.trim().toLowerCase()
  return students.filter((s) => {
    if (filters.slot && !s.availability.includes(filters.slot)) return false
    const aboutPerson = `${s.name} ${s.department}`.toLowerCase().includes(text)
    return s.offers.some((offer) => {
      const info = skill(offer.skillId)
      if (!info) return false
      if (filters.category && info.category !== filters.category) return false
      if (offer.level < filters.level) return false
      return aboutPerson || info.name.toLowerCase().includes(text)
    })
  })
}
