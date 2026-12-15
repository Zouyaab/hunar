/** Recognition without money: everything here is calculated from completed exchanges. */
import { isChain, learningLeg, participants, teachingLeg } from './exchange'
import type { Exchange, Review, SkillEntry, Student } from './types'

export type BadgeId = 'first-swap' | 'mentor' | 'polyglot' | 'chain-maker' | 'top-rated' | 'multi-talent'

export const BADGES: Record<BadgeId, { name: string; how: string }> = {
  'first-swap': { name: 'First Swap', how: 'Complete your first exchange' },
  mentor: { name: 'Mentor', how: 'Teach in 3 completed exchanges' },
  polyglot: { name: 'Polyglot Learner', how: 'Learn 3 different skills' },
  'chain-maker': { name: 'Chain Maker', how: 'Complete a 3-way chain' },
  'top-rated': { name: 'Top Rated', how: 'Average 4.5 or more from 2 reviews' },
  'multi-talent': { name: 'Multi-talent', how: 'Offer 3 or more skills' },
}

export interface Reputation {
  completed: Exchange[]
  reviews: Review[]
  /** null until somebody has left a review */
  rating: number | null
  hours: number
  badges: BadgeId[]
}

export function reputationOf(student: Student, exchanges: Exchange[]): Reputation {
  const completed = exchanges.filter((x) => x.status === 'completed' && participants(x).includes(student.id))
  const reviews = completed.flatMap((x) => x.reviews).filter((r) => r.aboutId === student.id)
  const rating = reviews.length ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : null
  const taught = completed.filter((x) => teachingLeg(x, student.id)).length
  const learned = new Set(completed.map((x) => learningLeg(x, student.id)?.skillId).filter(Boolean)).size

  const earned: Record<BadgeId, boolean> = {
    'first-swap': completed.length >= 1,
    mentor: taught >= 3,
    polyglot: learned >= 3,
    'chain-maker': completed.some(isChain),
    'top-rated': reviews.length >= 2 && rating !== null && rating >= 4.5,
    'multi-talent': student.offers.length >= 3,
  }
  return {
    completed,
    reviews,
    rating,
    hours: completed.reduce((sum, x) => sum + (x.session?.minutes ?? 0), 0) / 60,
    badges: (Object.keys(earned) as BadgeId[]).filter((id) => earned[id]),
  }
}

export interface Demand {
  skillId: string
  wanted: number
  offered: number
}

/** How many students want each skill and how many can teach it, most wanted first. */
export function demandAndSupply(students: Student[]): Demand[] {
  const table = new Map<string, Demand>()
  const row = (skillId: string) => {
    if (!table.has(skillId)) table.set(skillId, { skillId, wanted: 0, offered: 0 })
    return table.get(skillId)!
  }
  const each = (pick: (s: Student) => SkillEntry[], key: 'wanted' | 'offered') =>
    students.forEach((s) => pick(s).forEach((entry) => row(entry.skillId)[key]++))
  each((s) => s.wants, 'wanted')
  each((s) => s.offers, 'offered')
  return [...table.values()].sort((a, b) => b.wanted - a.wanted || a.offered - b.offered)
}
