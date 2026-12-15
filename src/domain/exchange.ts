/**
 * EXCHANGE RULES: which status can follow which, and who may act.
 *
 *   pending ──everyone accepts──► accepted ──► scheduled ──► completed
 *      ├──someone declines──► rejected
 *      └──(any time before completion)──► cancelled
 *
 * These are pure functions. They return a new exchange or throw a readable error.
 */
import type { Exchange, ExchangeStatus, Leg, LearningPlan, Review, Session } from './types'

const NEXT: Record<ExchangeStatus, ExchangeStatus[]> = {
  pending: ['accepted', 'rejected', 'cancelled'],
  accepted: ['scheduled', 'cancelled'],
  scheduled: ['scheduled', 'completed', 'cancelled'], // scheduled again = rescheduled
  completed: [],
  rejected: [],
  cancelled: [],
}

export class ExchangeError extends Error {}

export const participants = (x: Pick<Exchange, 'legs'>): string[] => [...new Set(x.legs.flatMap((l) => [l.teacherId, l.learnerId]))]
export const isChain = (x: Pick<Exchange, 'legs'>) => x.legs.length > 2
export const isActive = (x: Exchange) => x.status === 'accepted' || x.status === 'scheduled'
export const teachingLeg = (x: Pick<Exchange, 'legs'>, userId: string): Leg | undefined => x.legs.find((l) => l.teacherId === userId)
export const learningLeg = (x: Pick<Exchange, 'legs'>, userId: string): Leg | undefined => x.legs.find((l) => l.learnerId === userId)

/** True when this person still has to answer the request. */
export const awaits = (x: Exchange, userId: string) =>
  x.status === 'pending' && participants(x).includes(userId) && !x.acceptedBy.includes(userId)

function move(x: Exchange, userId: string, to: ExchangeStatus, changes: Partial<Exchange> = {}): Exchange {
  if (!participants(x).includes(userId)) throw new ExchangeError('You are not part of this exchange.')
  if (!NEXT[x.status].includes(to)) throw new ExchangeError(`This exchange is already ${x.status}.`)
  return { ...x, ...changes, status: to, updatedAt: new Date().toISOString() }
}

export function accept(x: Exchange, userId: string): Exchange {
  if (!awaits(x, userId)) throw new ExchangeError('This request is not waiting for your answer.')
  const acceptedBy = [...x.acceptedBy, userId]
  const everyoneIn = participants(x).every((id) => acceptedBy.includes(id))
  // In a 3-way chain the first yes keeps it pending until the last person agrees.
  return everyoneIn ? move(x, userId, 'accepted', { acceptedBy }) : { ...x, acceptedBy, updatedAt: new Date().toISOString() }
}

export function reject(x: Exchange, userId: string): Exchange {
  if (!awaits(x, userId)) throw new ExchangeError('This request is not waiting for your answer.')
  return move(x, userId, 'rejected')
}

export const cancel = (x: Exchange, userId: string) => move(x, userId, 'cancelled')

export function schedule(x: Exchange, userId: string, session: Session): Exchange {
  if (Number.isNaN(Date.parse(session.at))) throw new ExchangeError('Choose a date and time.')
  if (Date.parse(session.at) < Date.now()) throw new ExchangeError('Choose a time in the future.')
  if (!session.place.trim()) throw new ExchangeError('Add a meeting link or a place.')
  return move(x, userId, 'scheduled', { session })
}

export const complete = (x: Exchange, userId: string) => move(x, userId, 'completed')

export const attachPlan = (x: Exchange, plan: LearningPlan): Exchange => ({ ...x, plan })

export function review(x: Exchange, input: Omit<Review, 'at'>): Exchange {
  if (x.status !== 'completed') throw new ExchangeError('You can review once the exchange is completed.')
  const people = participants(x)
  if (input.byId === input.aboutId || !people.includes(input.byId) || !people.includes(input.aboutId))
    throw new ExchangeError('You can only review your exchange partners.')
  if (x.reviews.some((r) => r.byId === input.byId && r.aboutId === input.aboutId)) throw new ExchangeError('You already reviewed this person.')
  if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) throw new ExchangeError('Choose a rating from 1 to 5.')
  return { ...x, reviews: [...x.reviews, { ...input, text: input.text.trim(), at: new Date().toISOString() }] }
}
