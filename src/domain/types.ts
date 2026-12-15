// The whole data model in one place. Everything else in the app is built on these shapes.

export type CategoryId = 'tech' | 'design' | 'media' | 'business' | 'language' | 'music' | 'academic' | 'life'

/** 1 = Beginner, 2 = Intermediate, 3 = Advanced */
export type Level = 1 | 2 | 3

export interface Skill {
  id: string
  name: string
  category: CategoryId
  /** Four learning steps, used by the offline learning plan. */
  topics: string[]
}

/** For an offer, `level` is how well I know it. For a want, it is the level I want to reach. */
export interface SkillEntry {
  skillId: string
  level: Level
}

export type SlotId = 'wd-am' | 'wd-pm' | 'wd-eve' | 'we-am' | 'we-pm' | 'we-eve'

export interface Student {
  id: string
  name: string
  email: string
  department: string
  /** Year of study, 1 to 5 */
  year: number
  bio: string
  /** Index into the avatar colour set */
  avatar: number
  offers: SkillEntry[]
  wants: SkillEntry[]
  availability: SlotId[]
  joinedAt: string
}

/** One direction of teaching. A swap is two legs; a 3-way chain is three. */
export interface Leg {
  teacherId: string
  learnerId: string
  skillId: string
}

export type ExchangeStatus = 'pending' | 'accepted' | 'scheduled' | 'completed' | 'rejected' | 'cancelled'

export interface Session {
  /** ISO date and time */
  at: string
  minutes: number
  mode: 'online' | 'campus'
  place: string
}

export interface Review {
  byId: string
  aboutId: string
  rating: number
  text: string
  at: string
}

export interface PlanStep {
  title: string
  detail: string
}

export interface LearningPlan {
  /** One track per leg, in the same order as `legs` */
  tracks: { skillId: string; steps: PlanStep[] }[]
  tip: string
  source: 'ai' | 'offline'
}

export type WorkKind = 'pdf' | 'slides'

/** A file a student shares to show what they can do. The file itself is stored apart, under the same id. */
export interface WorkSample {
  id: string
  byId: string
  title: string
  fileName: string
  kind: WorkKind
  /** Bytes */
  size: number
  at: string
}

export interface Exchange {
  id: string
  initiatorId: string
  legs: Leg[]
  message: string
  status: ExchangeStatus
  /** Everyone who has said yes. The initiator says yes by sending the request. */
  acceptedBy: string[]
  session?: Session
  plan?: LearningPlan
  reviews: Review[]
  /** Files shared once the swap is accepted */
  work?: WorkSample[]
  createdAt: string
  updatedAt: string
}

export interface Notification {
  id: string
  userId: string
  exchangeId: string
  text: string
  read: boolean
  at: string
}

export interface Database {
  version: number
  students: Student[]
  customSkills: Skill[]
  exchanges: Exchange[]
  notifications: Notification[]
}
