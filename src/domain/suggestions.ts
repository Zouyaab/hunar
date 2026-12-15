/**
 * SKILL GAP: which skill should I offer next?
 *
 * Look at everyone who teaches something I want. What do THEY want to learn?
 * Offering that skill would turn a one-way match into a two-way swap.
 */
import type { Student } from './types'

export interface SkillGap {
  skillId: string
  /** Teachers who would become two-way partners */
  unlocks: Student[]
  /** The skills I want that those people teach */
  toLearn: string[]
}

export function skillGaps(me: Student, everyone: Student[]): SkillGap[] {
  const mine = new Set([...me.offers, ...me.wants].map((s) => s.skillId))
  const wanted = new Set(me.wants.map((s) => s.skillId))
  const gaps = new Map<string, SkillGap>()

  for (const other of everyone) {
    const teaches = other.offers.filter((o) => wanted.has(o.skillId)).map((o) => o.skillId)
    if (other.id === me.id || !teaches.length) continue
    // Someone I can already swap with does not need unlocking.
    if (other.wants.some((w) => me.offers.some((o) => o.skillId === w.skillId))) continue
    for (const { skillId } of other.wants) {
      if (mine.has(skillId)) continue
      const gap = gaps.get(skillId) ?? { skillId, unlocks: [], toLearn: [] }
      gap.unlocks.push(other)
      gap.toLearn = [...new Set([...gap.toLearn, ...teaches])]
      gaps.set(skillId, gap)
    }
  }
  return [...gaps.values()].sort((a, b) => b.unlocks.length - a.unlocks.length)
}
