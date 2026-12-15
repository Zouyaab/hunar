import type { Level, SkillEntry, SlotId, Student } from '../src/domain/types'

const entries = (list: [string, Level][]): SkillEntry[] => list.map(([skillId, level]) => ({ skillId, level }))

export function student(id: string, offers: [string, Level][], wants: [string, Level][], availability: SlotId[] = ['wd-eve', 'we-am']): Student {
  return { id, name: id, email: `${id}@x.edu`, department: 'CS', year: 1, bio: '', avatar: 0, offers: entries(offers), wants: entries(wants), availability, joinedAt: '' }
}
