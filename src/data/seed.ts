/** Fictional demo students and exchanges, so the app looks alive on first launch. */
import type { Database, Exchange, ExchangeStatus, Leg, Level, Review, SkillEntry, SlotId, Student } from '../domain/types'

export const SEED_VERSION = 1

const HOUR = 36e5
const DAY = 24 * HOUR
const entries = (list: string): SkillEntry[] =>
  list.split(' ').map((item) => {
    const [skillId, level] = item.split(':')
    return { skillId, level: Number(level) as Level }
  })

type Row = [id: string, name: string, department: string, year: number, offers: string, wants: string, slots: string, bio: string]

// Skill lists read as "skill:level". For wants, the level is the goal.
const ROWS: Row[] = [
  ['ayesha', 'Ayesha Khan', 'Media Studies', 3, 'graphic-design:3 logo-design:2', 'python:1', 'wd-eve we-am we-pm', 'I design posters for half the societies on campus. Now I want to automate the boring parts with Python.'],
  ['bilal', 'Bilal Ahmed', 'Computer Science', 4, 'python:3 data-analysis:2', 'graphic-design:1', 'wd-eve we-am', 'Final-year CS student. My code works, my slides look terrible. Looking for a patient design teacher.'],
  ['hamza', 'Hamza Siddiqui', 'Mechatronics', 2, 'guitar:3 arduino:2', 'ui-ux:1 turkish:1', 'wd-pm wd-eve we-eve', 'I build small robots by day and play guitar at night. Trying to design an app for my robot arm.'],
  ['zara', 'Zara Malik', 'Software Engineering', 3, 'ui-ux:3 react:2', 'public-speaking:2 photography:1', 'wd-eve we-pm', 'Interface designer who codes. Presentations still make me nervous, so let us fix that together.'],
  ['omar', 'Omar Farooq', 'Business Administration', 4, 'public-speaking:3 digital-marketing:3', 'guitar:1 video-editing:1', 'wd-eve we-pm we-eve', 'Debate society president. I can get you comfortable on any stage.'],
  ['fatima', 'Fatima Noor', 'English', 2, 'english:3 content-writing:3 calligraphy:2', 'web-dev:1 excel:1', 'wd-am wd-pm we-am', 'I write for the campus magazine and want to build my own portfolio site.'],
  ['usman', 'Usman Tariq', 'Software Engineering', 3, 'web-dev:3 react:3 java:2', 'english:2 fitness:1', 'wd-pm we-am we-pm', 'Full-stack developer. Preparing for interviews and want to sound more confident in English.'],
  ['mahnoor', 'Mahnoor Sheikh', 'Media Studies', 2, 'video-editing:3 photography:3 motion-graphics:2', 'digital-marketing:2 seo:1', 'wd-eve we-am we-pm', 'I film and edit campus events. Next step is getting people to actually watch them.'],
  ['ali', 'Ali Raza', 'Electrical Engineering', 3, 'calculus:3 physics:3 cpp:2', 'cad:1 machine-learning:1', 'wd-am wd-eve', 'The friend everyone calls the night before a calculus paper.'],
  ['hira', 'Hira Qureshi', 'Aerospace Engineering', 4, 'cad:3 3d-modeling:3', 'calculus:2 python:2', 'wd-eve we-am', 'I model drone parts for our design team and would like to simulate them too.'],
  ['saad', 'Saad Iqbal', 'Artificial Intelligence', 4, 'machine-learning:3 python:3 research-writing:2', 'cooking:1 chinese:1', 'wd-pm we-pm', 'Working on Urdu speech recognition. Living in the hostel, surviving on noodles. Please help.'],
  ['sana', 'Sana Yousuf', 'Psychology', 2, 'cooking:3 sketching:2 turkish:2', 'research-writing:2 english:2', 'wd-pm we-pm we-eve', 'I cook, I draw, and I picked up Turkish from dramas and two years of proper lessons.'],
  ['danish', 'Danish Mehmood', 'Cyber Security', 3, 'cyber-security:3 cpp:2', 'video-editing:2 podcasting:1', 'wd-eve we-eve', 'Starting a channel that explains online safety in Urdu. I need help on the editing side.'],
  ['maryam', 'Maryam Javed', 'Business Administration', 1, 'excel:3 fitness:2', 'graphic-design:1 public-speaking:1', 'wd-am we-am', 'Spreadsheet person and morning runner. First year, saying yes to everything.'],
]

export function createSeed(now = Date.now()): Database {
  const ago = (ms: number) => new Date(now - ms).toISOString()

  const students: Student[] = ROWS.map(([id, name, department, year, offers, wants, slots, bio], i) => ({
    id, name, department, year, bio,
    email: `${id}@demo.edu`,
    avatar: i % 6,
    offers: entries(offers),
    wants: entries(wants),
    availability: slots.split(' ') as SlotId[],
    joinedAt: ago((40 - i) * DAY),
  }))

  // "teacher>learner:skill"
  const legs = (text: string): Leg[] =>
    text.split(' ').map((item) => {
      const [people, skillId] = item.split(':')
      const [teacherId, learnerId] = people.split('>')
      return { teacherId, learnerId, skillId }
    })
  const said = (byId: string, aboutId: string, rating: number, text: string, daysAgo: number): Review => ({ byId, aboutId, rating, text, at: ago(daysAgo * DAY) })

  let count = 0
  const exchange = (status: ExchangeStatus, initiatorId: string, legText: string, daysAgo: number, message: string, extra: Partial<Exchange> = {}): Exchange => {
    const parsed = legs(legText)
    return {
      id: `demo-${++count}`, initiatorId, legs: parsed, message, status,
      acceptedBy: status === 'pending' ? [initiatorId] : [...new Set(parsed.map((l) => l.teacherId))],
      reviews: [], createdAt: ago(daysAgo * DAY), updatedAt: ago(Math.max(0, daysAgo - 1) * DAY),
      ...extra,
    }
  }
  const met = (daysAgo: number, minutes: number, mode: 'online' | 'campus', place: string) => ({ session: { at: ago(daysAgo * DAY), minutes, mode, place } })

  const exchanges: Exchange[] = [
    exchange('pending', 'maryam', 'maryam>ayesha:excel ayesha>maryam:graphic-design', 0.2, 'Hi Ayesha! I saw your society posters. Could you teach me the basics? I can help you with Excel in return.'),
    exchange('pending', 'danish', 'danish>mahnoor:cyber-security mahnoor>danish:video-editing', 1, 'I am starting a channel about online safety and would love to learn how you edit.'),
    exchange('accepted', 'usman', 'usman>fatima:web-dev fatima>usman:english', 3, 'Your portfolio site for my interview practice. Deal?'),
    exchange('scheduled', 'hira', 'hira>ali:cad ali>hira:calculus', 5, 'You help me survive calculus, I will make AutoCAD painless.', {
      session: { at: new Date(now + 2 * DAY).toISOString(), minutes: 90, mode: 'campus', place: 'Library, study room 2' },
    }),
    exchange('completed', 'mahnoor', 'mahnoor>omar:video-editing omar>mahnoor:digital-marketing', 20, 'Reels for strategy?', {
      ...met(14, 120, 'campus', 'Media lab'),
      reviews: [said('mahnoor', 'omar', 5, 'Gave me a full content plan for the film society. Very clear teacher.', 13), said('omar', 'mahnoor', 5, 'I can finally cut my own debate clips.', 13)],
    }),
    exchange('completed', 'sana', 'sana>saad:cooking saad>sana:research-writing', 16, 'I will trade real food for help with my literature review.', {
      ...met(10, 120, 'campus', 'Hostel kitchen'),
      reviews: [said('saad', 'sana', 5, 'I made daal. It was good. I am a changed person.', 9), said('sana', 'saad', 4, 'Really helped me structure my review.', 9)],
    }),
    exchange('completed', 'ayesha', 'ayesha>omar:logo-design omar>ayesha:public-speaking', 25, 'A logo for the debate society in exchange for stage confidence?', {
      ...met(21, 60, 'online', 'Video call'),
      reviews: [said('omar', 'ayesha', 5, 'Explained every design choice. Our logo looks professional now.', 20), said('ayesha', 'omar', 4, 'Good tips for staying calm on stage.', 20)],
    }),
    exchange('completed', 'bilal', 'bilal>saad:data-analysis saad>bilal:machine-learning', 30, 'Want to swap notes on data work?', {
      ...met(26, 90, 'online', 'Video call'),
      reviews: [said('saad', 'bilal', 5, 'Patient and well prepared.', 25), said('bilal', 'saad', 5, 'Made model evaluation click for me.', 25)],
    }),
    exchange('completed', 'usman', 'usman>zara:react zara>usman:ui-ux', 34, 'Hooks for wireframes?', {
      ...met(29, 120, 'campus', 'Computer lab 3'),
      reviews: [said('zara', 'usman', 5, 'Great pairing session, we built a whole screen.', 28)],
    }),
  ]

  const note = (id: string, userId: string, exchangeId: string, text: string, daysAgo: number) => ({ id, userId, exchangeId, text, read: false, at: ago(daysAgo * DAY) })
  return {
    version: SEED_VERSION,
    students,
    customSkills: [],
    exchanges,
    notifications: [
      note('n1', 'ayesha', 'demo-1', 'Maryam Javed sent you an exchange request.', 0.2),
      note('n2', 'mahnoor', 'demo-2', 'Danish Mehmood sent you an exchange request.', 1),
    ],
  }
}
