/**
 * 3-WAY SKILL CHAINS
 *
 * Sometimes nobody can swap with me directly, but three people can help each other:
 *
 *     B teaches me  →  C teaches B  →  I teach C
 *
 * Think of students as dots, with an arrow from a learner to each person who can teach
 * them. A chain is a triangle of arrows that starts and ends at me. Two nested loops find
 * them all, which is at most n² checks: instant for thousands of students.
 */
import { overlap, rankMatches, sharedSlots, timeFit, type MatchedSkill } from './matching'
import type { Leg, Student } from './types'

export interface Chain {
  /** [me, the person who teaches me, the person I teach] */
  members: [Student, Student, Student]
  legs: Leg[]
  score: number
}

/** Chains for skills I want and cannot already get from a direct two-way swap. */
export function findChains(me: Student, everyone: Student[]): Chain[] {
  const others = everyone.filter((s) => s.id !== me.id)
  const alreadyCovered = new Set(
    rankMatches(me, others).filter((m) => m.kind === 'perfect').flatMap((m) => m.canTeachMe.map((s) => s.skillId)),
  )
  const stillWanted = me.wants.filter((w) => !alreadyCovered.has(w.skillId))

  const chains: Chain[] = []
  for (const b of others) {
    const bTeachesMe = overlap(b.offers, stillWanted)[0]
    if (!bTeachesMe) continue
    for (const c of others) {
      if (c.id === b.id) continue
      const cTeachesB = overlap(c.offers, b.wants)[0]
      const iTeachC = overlap(me.offers, c.wants)[0]
      if (!cTeachesB || !iTeachC) continue
      chains.push({
        members: [me, b, c],
        legs: [
          { teacherId: b.id, learnerId: me.id, skillId: bTeachesMe.skillId },
          { teacherId: c.id, learnerId: b.id, skillId: cTeachesB.skillId },
          { teacherId: me.id, learnerId: c.id, skillId: iTeachC.skillId },
        ],
        score: chainScore([bTeachesMe, cTeachesB, iTeachC], [me, b, c]),
      })
    }
  }
  return chains.sort((x, y) => y.score - x.score)
}

/** 60 points for closing the loop, 20 for skill levels, 20 for shared free time. */
function chainScore(skills: MatchedSkill[], [a, b, c]: [Student, Student, Student]): number {
  const level = skills.reduce((sum, s) => sum + s.fit, 0) / 3
  const time = (timeFit(sharedSlots(a, b)) + timeFit(sharedSlots(b, c)) + timeFit(sharedSlots(c, a))) / 3
  return Math.round(60 + 20 * level + 20 * time)
}
