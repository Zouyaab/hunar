/**
 * MATCHING ENGINE: how well do two students fit as exchange partners?
 *
 * A pure function: same students in, same score out. Points add up to 100:
 *
 *   25  they can teach something I want to learn
 *   20  I can teach something they want to learn
 *   25  bonus when BOTH are true (a real two-way swap)
 *   15  teaching level is high enough for what the learner wants
 *   15  we are free at the same times
 *
 * Because of the bonus, the weakest two-way swap (74.5 points) always beats the
 * strongest one-way match (55 points). No shared skill means no match at all.
 */
import type { Level, SkillEntry, SlotId, Student } from './types'

export const WEIGHTS = { learn: 25, teach: 20, mutual: 25, level: 15, time: 15 } as const

export type MatchKind = 'perfect' | 'learn' | 'teach'

export interface MatchedSkill {
  skillId: string
  offered: Level
  wanted: Level
  /** 0 to 1 */
  fit: number
}

export interface Match {
  student: Student
  kind: MatchKind
  score: number
  /** Skills they can teach me, best fit first */
  canTeachMe: MatchedSkill[]
  /** Skills I can teach them, best fit first */
  canLearnFromMe: MatchedSkill[]
  sharedSlots: SlotId[]
  breakdown: { label: string; points: number; max: number }[]
}

export const MATCH_LABEL: Record<MatchKind, string> = {
  perfect: 'Perfect swap',
  learn: 'You can learn from them',
  teach: 'They want your skill',
}

/** A teacher at or above the wanted level is a full fit. Each level below costs 0.35. */
export function levelFit(offered: Level, wanted: Level): number {
  return offered >= wanted ? 1 : 1 - 0.35 * (wanted - offered)
}

/** Every skill that appears in both lists, best level fit first. */
export function overlap(offers: SkillEntry[], wants: SkillEntry[]): MatchedSkill[] {
  return wants
    .flatMap((want) => {
      const offer = offers.find((o) => o.skillId === want.skillId)
      return offer ? [{ skillId: want.skillId, offered: offer.level, wanted: want.level, fit: levelFit(offer.level, want.level) }] : []
    })
    .sort((a, b) => b.fit - a.fit)
}

export function sharedSlots(a: Student, b: Student): SlotId[] {
  return a.availability.filter((slot) => b.availability.includes(slot))
}

/** Two shared time slots are plenty for a weekly session, so that earns full marks. */
export function timeFit(shared: SlotId[]): number {
  return Math.min(shared.length, 2) / 2
}

export function matchStudents(me: Student, other: Student): Match | null {
  if (me.id === other.id) return null

  const canTeachMe = overlap(other.offers, me.wants)
  const canLearnFromMe = overlap(me.offers, other.wants)
  const learn = canTeachMe.length > 0
  const teach = canLearnFromMe.length > 0
  if (!learn && !teach) return null

  const bestFits = [canTeachMe[0]?.fit, canLearnFromMe[0]?.fit].filter((fit) => fit !== undefined)
  const averageLevelFit = bestFits.reduce((sum, fit) => sum + fit, 0) / bestFits.length
  const shared = sharedSlots(me, other)

  const breakdown = [
    { label: 'They teach what you want', points: learn ? WEIGHTS.learn : 0, max: WEIGHTS.learn },
    { label: 'You teach what they want', points: teach ? WEIGHTS.teach : 0, max: WEIGHTS.teach },
    { label: 'It works both ways', points: learn && teach ? WEIGHTS.mutual : 0, max: WEIGHTS.mutual },
    { label: 'Skill levels fit', points: WEIGHTS.level * averageLevelFit, max: WEIGHTS.level },
    { label: 'Free at the same time', points: WEIGHTS.time * timeFit(shared), max: WEIGHTS.time },
  ]

  return {
    student: other,
    kind: learn && teach ? 'perfect' : learn ? 'learn' : 'teach',
    score: Math.round(breakdown.reduce((sum, part) => sum + part.points, 0)),
    canTeachMe,
    canLearnFromMe,
    sharedSlots: shared,
    breakdown,
  }
}

/** Everyone who fits, best first. */
export function rankMatches(me: Student, everyone: Student[]): Match[] {
  return everyone
    .map((other) => matchStudents(me, other))
    .filter((match) => match !== null)
    .sort((a, b) => b.score - a.score || a.student.name.localeCompare(b.student.name))
}
