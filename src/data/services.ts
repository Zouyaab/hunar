/**
 * SERVICES: every action a student can take. Screens call these and never touch storage.
 * Each one checks the rules in src/domain, saves, and notifies the other people involved.
 */
import * as rules from '../domain/exchange'
import { BASE_SKILLS, GENERIC_TOPICS } from '../domain/catalog'
import type { CategoryId, Database, Exchange, LearningPlan, Leg, Session, Skill, Student } from '../domain/types'
import { read, setUserId, write } from './db'

const newId = () => crypto.randomUUID()
const now = () => new Date().toISOString()
const nameOf = (db: Database, id: string) => db.students.find((s) => s.id === id)?.name ?? 'Someone'

// ---- Account (simulated: no passwords in this demo) ----

export function signUp(name: string, email: string): Student {
  const cleanEmail = email.trim().toLowerCase()
  if (read().students.some((s) => s.email === cleanEmail)) throw new Error('That email already has a profile. Log in instead.')
  const student: Student = {
    id: newId(), name: name.trim(), email: cleanEmail, department: '', year: 1, bio: '',
    avatar: Math.floor(Math.random() * 6), offers: [], wants: [], availability: [], joinedAt: now(),
  }
  write((db) => ({ ...db, students: [...db.students, student] }))
  setUserId(student.id)
  return student
}

export function logIn(email: string): Student {
  const student = read().students.find((s) => s.email === email.trim().toLowerCase())
  if (!student) throw new Error('No profile uses that email. Check it, or sign up.')
  setUserId(student.id)
  return student
}

// ---- Profile and skills ----

export const isProfileReady = (s: Student) => Boolean(s.department && s.offers.length && s.wants.length && s.availability.length)

export function saveProfile(student: Student): void {
  write((db) => ({ ...db, students: db.students.map((s) => (s.id === student.id ? student : s)) }))
}

export const allSkills = (db: Database): Skill[] => [...BASE_SKILLS, ...db.customSkills]

/** Add a skill that is not in the catalog. Returns the existing one if the name is taken. */
export function addSkill(name: string, category: CategoryId): Skill {
  const clean = name.trim()
  const existing = allSkills(read()).find((s) => s.name.toLowerCase() === clean.toLowerCase())
  if (existing) return existing
  const skill: Skill = { id: newId(), name: clean, category, topics: GENERIC_TOPICS }
  write((db) => ({ ...db, customSkills: [...db.customSkills, skill] }))
  return skill
}

// ---- Exchanges ----

const legKey = (legs: Leg[]) => legs.map((l) => `${l.teacherId}>${l.learnerId}:${l.skillId}`).sort().join('|')

export function sendRequest(initiatorId: string, legs: Leg[], message: string): Exchange {
  const open = read().exchanges.filter((x) => x.status === 'pending' || rules.isActive(x))
  if (open.some((x) => legKey(x.legs) === legKey(legs))) throw new Error('This exchange is already open. Find it in My exchanges.')
  const exchange: Exchange = {
    id: newId(), initiatorId, legs, message: message.trim(), status: 'pending',
    acceptedBy: [initiatorId], reviews: [], createdAt: now(), updatedAt: now(),
  }
  write((db) =>
    withNotice({ ...db, exchanges: [exchange, ...db.exchanges] }, exchange, initiatorId,
      rules.isChain(exchange) ? 'invited you to a 3-way chain.' : 'sent you an exchange request.'))
  return exchange
}

/** Notify everyone in the exchange except the person who acted. */
function withNotice(db: Database, x: Exchange, actorId: string, text: string): Database {
  const notices = rules.participants(x).filter((id) => id !== actorId).map((userId) => ({
    id: newId(), userId, exchangeId: x.id, text: `${nameOf(db, actorId)} ${text}`, read: false, at: now(),
  }))
  return { ...db, notifications: [...notices, ...db.notifications] }
}

function update(id: string, actorId: string, change: (x: Exchange) => Exchange, notice?: (x: Exchange) => string): void {
  write((db) => {
    const current = db.exchanges.find((x) => x.id === id)
    if (!current) throw new Error('That exchange no longer exists.')
    const next = change(current)
    const saved = { ...db, exchanges: db.exchanges.map((x) => (x.id === id ? next : x)) }
    return notice ? withNotice(saved, next, actorId, notice(next)) : saved
  })
}

export const acceptRequest = (id: string, userId: string) =>
  update(id, userId, (x) => rules.accept(x, userId), (x) => (x.status === 'accepted' ? 'accepted. Your exchange is on!' : 'accepted. One more answer to go.'))
export const rejectRequest = (id: string, userId: string) => update(id, userId, (x) => rules.reject(x, userId), () => 'declined the exchange request.')
export const cancelExchange = (id: string, userId: string) => update(id, userId, (x) => rules.cancel(x, userId), () => 'cancelled the exchange.')
export const scheduleSession = (id: string, userId: string, session: Session) =>
  update(id, userId, (x) => rules.schedule(x, userId, session), () => 'set a time for your session.')
export const completeExchange = (id: string, userId: string) =>
  update(id, userId, (x) => rules.complete(x, userId), () => 'marked your exchange as completed. Leave a review!')
export const savePlan = (id: string, userId: string, plan: LearningPlan) => update(id, userId, (x) => rules.attachPlan(x, plan))
export const leaveReview = (id: string, byId: string, aboutId: string, rating: number, text: string) =>
  update(id, byId, (x) => rules.review(x, { byId, aboutId, rating, text }), () => 'left a review.')

export function markRead(userId: string): void {
  if (!read().notifications.some((n) => n.userId === userId && !n.read)) return
  write((db) => ({ ...db, notifications: db.notifications.map((n) => (n.userId === userId ? { ...n, read: true } : n)) }))
}
