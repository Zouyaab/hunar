/**
 * SERVICES: every action a student can take. Screens call these and never touch storage.
 * Each one checks the rules in src/domain, saves, and notifies the other people involved.
 */
import * as rules from '../domain/exchange'
import * as workRules from '../domain/work'
import { BASE_SKILLS, GENERIC_TOPICS } from '../domain/catalog'
import type { CategoryId, Database, Exchange, LearningPlan, Leg, Session, Skill, Student, WorkSample } from '../domain/types'
import { read, setUserId, write } from './db'
import { deleteFile, getFile, putFile } from './files'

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
export function cancelExchange(id: string, userId: string): void {
  const work = read().exchanges.find((x) => x.id === id)?.work ?? []
  update(id, userId, (x) => ({ ...rules.cancel(x, userId), work: [] }), () => 'cancelled the exchange.')
  work.forEach((w) => void deleteFile(w.id).catch(() => {})) // shared files do not outlive a cancelled swap
}
export const scheduleSession = (id: string, userId: string, session: Session) =>
  update(id, userId, (x) => rules.schedule(x, userId, session), () => 'set a time for your session.')
export const completeExchange = (id: string, userId: string) =>
  update(id, userId, (x) => rules.complete(x, userId), () => 'marked your exchange as completed. Leave a review!')
export const savePlan = (id: string, userId: string, plan: LearningPlan) => update(id, userId, (x) => rules.attachPlan(x, plan))
export const leaveReview = (id: string, byId: string, aboutId: string, rating: number, text: string) =>
  update(id, byId, (x) => rules.review(x, { byId, aboutId, rating, text }), () => 'left a review.')

// ---- Work samples ----

/** Check a file before asking for its title, so mistakes show up early. */
export const checkWorkFile = async (file: File) =>
  workRules.checkFile(file.name, file.size, new Uint8Array(await file.slice(0, 8).arrayBuffer()))

export async function shareWork(exchangeId: string, userId: string, title: string, file: File): Promise<void> {
  const sample: WorkSample = { id: newId(), byId: userId, title, fileName: file.name, kind: await checkWorkFile(file), size: file.size, at: now() }
  const exchange = read().exchanges.find((x) => x.id === exchangeId)
  if (exchange) workRules.addWork(exchange, sample) // throws before anything is stored
  await putFile(sample.id, file).catch(() => {
    throw new Error('This browser could not save the file. Free some space, or leave private mode.')
  })
  try {
    update(exchangeId, userId, (x) => workRules.addWork(x, sample), () => 'shared some of their work with you.')
  } catch (error) {
    await deleteFile(sample.id).catch(() => {})
    throw error
  }
}

export async function unshareWork(exchangeId: string, userId: string, workId: string): Promise<void> {
  update(exchangeId, userId, (x) => workRules.removeWork(x, userId, workId))
  await deleteFile(workId).catch(() => {})
}

/** A PDF opens in a new tab. Browsers cannot show slides, so those download. */
export async function openWork(work: WorkSample): Promise<void> {
  const file = await getFile(work.id).catch(() => undefined)
  if (!file) throw new Error('That file is not on this device any more.')
  // The type is set from our own check, never from the uploaded file.
  const url = URL.createObjectURL(new Blob([file], { type: work.kind === 'pdf' ? 'application/pdf' : 'application/octet-stream' }))
  const link = document.createElement('a')
  link.href = url
  if (work.kind === 'pdf') link.target = '_blank'
  else link.download = work.fileName
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

export function markRead(userId: string): void {
  if (!read().notifications.some((n) => n.userId === userId && !n.read)) return
  write((db) => ({ ...db, notifications: db.notifications.map((n) => (n.userId === userId ? { ...n, read: true } : n)) }))
}
