/** Answers used when there is no API key or no internet. Built from the same data the AI would get. */
import { GENERIC_TOPICS, LEVELS, SLOTS } from '../domain/catalog'
import type { Match } from '../domain/matching'
import type { SkillGap } from '../domain/suggestions'
import type { LearningPlan, Leg, Level, Skill, Student } from '../domain/types'

export const firstName = (s: Student) => s.name.split(' ')[0]
const slotName = (id: string) => SLOTS.find((s) => s.id === id)?.name.toLowerCase() ?? ''

/** The plain-language reason shown on every match card. */
export function matchReason(match: Match, skillName: (id: string) => string): string {
  const name = firstName(match.student)
  const learn = match.canTeachMe[0]
  const teach = match.canLearnFromMe[0]
  const time = match.sharedSlots.length ? ` You are both free on ${slotName(match.sharedSlots[0])}.` : ' You will need to find a time that suits you both.'
  const level = (l: Level) => LEVELS[l].toLowerCase()

  if (learn && teach)
    return `${name} can teach you ${skillName(learn.skillId)} at ${level(learn.offered)} level and wants to learn ${skillName(teach.skillId)}, which you offer.${time}`
  if (learn) return `${name} can teach you ${skillName(learn.skillId)} at ${level(learn.offered)} level. None of your skills are on their list yet, so suggest one in your message.${time}`
  return `${name} wants to learn ${skillName(teach.skillId)}, which you offer. Look through their skills for something you would enjoy.${time}`
}

export function firstMessage(me: Student, partner: Student, learn: string, teach: string): string {
  return `Hi ${firstName(partner)}! I'm ${firstName(me)}${me.department ? ` from ${me.department}` : ''}. I'd love to learn ${learn} from you, and I can teach you ${teach} in return. Shall we start with a one-hour session this week?`
}

export function offlinePlan(legs: Leg[], skill: (id: string) => Skill | undefined): LearningPlan {
  const activity = [
    'Week 1, session 1: the teacher shows one example slowly, then the learner repeats it without help.',
    'Week 1, session 2: the learner does a small task out loud while the teacher watches and gives hints.',
    'Week 2, session 1: the learner picks an example they care about. The teacher reviews it and suggests two improvements.',
    'Week 2, session 2: finish the piece together and note what to practise next.',
  ]
  return {
    tracks: legs.map((leg) => ({
      skillId: leg.skillId,
      steps: (skill(leg.skillId)?.topics ?? GENERIC_TOPICS).map((topic, i) => ({
        title: topic,
        detail: activity[i],
      })),
    })),
    tip: 'Split each session in half so everyone teaches and everyone learns. End by agreeing what to practise next.',
    source: 'offline',
  }
}

export interface Suggestions {
  ideas: { skillId: string; reason: string }[]
  bioTip: string
}

export function offlineSuggestions(me: Student, gaps: SkillGap[], skillName: (id: string) => string): Suggestions {
  return {
    ideas: gaps.slice(0, 3).map((gap) => ({
      skillId: gap.skillId,
      reason: `${gap.unlocks.map(firstName).slice(0, 2).join(' and ')} ${gap.unlocks.length > 1 ? 'want' : 'wants'} this and can teach you ${skillName(gap.toLearn[0])}. Even beginner level is enough to start a swap.`,
    })),
    bioTip: me.bio.length < 60 ? 'Add one thing you have made and one thing you want to make. It gives people an easy way to start a conversation.' : 'Your bio has good detail. Mention a small project you would like to finish with a partner.',
  }
}
