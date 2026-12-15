/** Talks to our own server, never to the AI provider. Every call has an offline answer ready. */
import { LEVELS, SLOTS } from '../domain/catalog'
import type { Match } from '../domain/matching'
import type { SkillGap } from '../domain/suggestions'
import type { LearningPlan, Leg, Skill, Student } from '../domain/types'
import { firstMessage, firstName, matchReason, offlinePlan, offlineSuggestions, type Suggestions } from './offline'

export type Source = 'ai' | 'offline'

let status: Promise<boolean> | undefined
/** Is a key set on the server? Asked once, then remembered. */
export const isAiLive = () =>
  (status ??= fetch('/api/ai')
    .then(async (response) => response.ok && (await response.json()).live === true)
    .catch(() => false))

/** Ask the server. On any failure, or an answer that does not pass `isValid`, use the offline one. */
async function ask<T>(task: string, input: unknown, isValid: (answer: T) => boolean, offline: T): Promise<{ answer: T; source: Source }> {
  if (!(await isAiLive())) return { answer: offline, source: 'offline' }
  try {
    const response = await fetch(`/api/ai/${task}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
      signal: AbortSignal.timeout(40_000),
    })
    if (response.ok) {
      const answer = (await response.json()) as T
      if (isValid(answer)) return { answer, source: 'ai' }
    }
  } catch {
    // fall through to the offline answer
  }
  return { answer: offline, source: 'offline' }
}

type SkillName = (id: string) => string

/** What the AI sees about a student: first name only, and never the email. */
const describe = (s: Student, name: SkillName) => ({
  name: firstName(s), department: s.department, year: s.year, bio: s.bio,
  offers: s.offers.map((o) => `${name(o.skillId)} (${LEVELS[o.level]})`),
  wants: s.wants.map((w) => `${name(w.skillId)} (goal: ${LEVELS[w.level]})`),
})

export interface MatchNote {
  reason: string
  message: string
}

export function explainMatch(me: Student, match: Match, learnId: string, teachId: string, name: SkillName) {
  return ask<MatchNote>(
    'match',
    {
      me: describe(me, name), partner: describe(match.student, name),
      proposedSwap: { iLearn: name(learnId), iTeach: name(teachId) },
      matchScore: match.score,
      sharedFreeTime: match.sharedSlots.map((id) => SLOTS.find((s) => s.id === id)?.name),
    },
    (a) => Boolean(a.reason && a.message),
    { reason: matchReason(match, name), message: firstMessage(me, match.student, name(learnId), name(teachId)) },
  )
}

export async function makePlan(legs: Leg[], students: Student[], skill: (id: string) => Skill | undefined): Promise<LearningPlan> {
  const person = (id: string) => students.find((s) => s.id === id)
  const offline = offlinePlan(legs, skill)
  const { answer, source } = await ask<Pick<LearningPlan, 'tracks' | 'tip'>>(
    'plan',
    {
      legs: legs.map((leg) => {
        const teacher = person(leg.teacherId)
        const learner = person(leg.learnerId)
        return {
          skill: skill(leg.skillId)?.name,
          teacher: teacher && firstName(teacher),
          teacherLevel: LEVELS[teacher?.offers.find((o) => o.skillId === leg.skillId)?.level ?? 2],
          learner: learner && firstName(learner),
          learnerGoal: LEVELS[learner?.wants.find((w) => w.skillId === leg.skillId)?.level ?? 1],
          learnerBio: learner?.bio,
        }
      }),
    },
    (a) => a.tracks?.length === legs.length && a.tracks.every((t) => t.steps?.length > 0),
    offline,
  )
  return { tracks: legs.map((leg, i) => ({ skillId: leg.skillId, steps: answer.tracks[i].steps })), tip: answer.tip, source }
}

export function suggestSkills(me: Student, gaps: SkillGap[], name: SkillName) {
  const candidates = gaps.slice(0, 10)
  const known = new Set(candidates.map((g) => g.skillId))
  return ask<Suggestions>(
    'suggest',
    {
      student: describe(me, name),
      candidates: candidates.map((g) => ({ skillId: g.skillId, skill: name(g.skillId), teachersLookingForIt: g.unlocks.length, wouldUnlockLearning: g.toLearn.map(name) })),
    },
    (a) => Array.isArray(a.ideas) && a.ideas.every((idea) => known.has(idea.skillId)),
    offlineSuggestions(me, gaps, name),
  )
}
